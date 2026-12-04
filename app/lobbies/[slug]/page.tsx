import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getViewerContext } from "@/lib/queries";
import { effectiveAvailability } from "@/lib/availability";
import { LOCATION_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/time";
import { displayHost } from "@/lib/utils";
import { Countdown } from "@/components/ui/Countdown";
import { BuildersDirectory, TeamsBoard } from "@/components/board/Boards";
import { JoinLobbyButton } from "@/components/lobbies/JoinLobbyButton";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lobby = await prisma.eventLobby.findUnique({ where: { slug }, select: { name: true, description: true } });
  return lobby ? { title: lobby.name, description: lobby.description } : { title: "Lobby not found" };
}

export default async function LobbyPage({ params }: Props) {
  const { slug } = await params;
  const [lobby, user] = await Promise.all([prisma.eventLobby.findUnique({ where: { slug } }), getCurrentUser()]);
  if (!lobby || (lobby.isArchived && user?.role !== "ADMIN")) notFound();

  const [viewer, joined] = await Promise.all([
    getViewerContext(user),
    user
      ? prisma.eventLobby.count({ where: { id: lobby.id, builders: { some: { id: user.id } } } })
      : Promise.resolve(0),
  ]);
  const available = user ? effectiveAvailability(user.availabilityStatus, user.availabilityExpiresAt) : "BUSY";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="grid grid-cols-1 gap-6 border-b border-line pb-6 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="meta">
            Lobby · {LOCATION_LABELS[lobby.mode]}
            {lobby.location ? ` · ${lobby.location}` : ""}
            {lobby.isArchived ? " · Archived" : ""}
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl">{lobby.name}</h1>
          <p className="mt-2 max-w-2xl text-muted">{lobby.description}</p>
          <div className="mt-3 flex flex-wrap gap-4 font-mono text-xs">
            {lobby.eventDate ? (
              <span>
                {formatDateTime(lobby.eventDate)} · <Countdown target={lobby.eventDate} />
              </span>
            ) : (
              <span className="text-muted">Ongoing</span>
            )}
            {lobby.websiteUrl ? (
              <a href={lobby.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                <ExternalLink size={11} /> {displayHost(lobby.websiteUrl)}
              </a>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <Link href={`/teams/new?lobby=${lobby.slug}`} className="btn-primary">
            <Plus size={14} /> Post a team here
          </Link>
          <JoinLobbyButton
            lobbyId={lobby.id}
            joined={joined > 0}
            signedIn={Boolean(user)}
            available={available === "AVAILABLE_NOW" || available === "OPEN_TO_OFFERS"}
          />
        </div>
      </header>

      <section className="py-8">
        <h2 className="section-title mb-3">Teams recruiting</h2>
        <TeamsBoard filters={{}} viewer={viewer} lobbyId={lobby.id} limit={60} />
      </section>

      <section className="border-t border-line py-8">
        <h2 className="section-title mb-1">Solo builders in this lobby</h2>
        <p className="mb-4 text-sm text-muted">Available builders who joined this lobby. Leads can invite them straight to a slot.</p>
        <BuildersDirectory filters={{}} viewer={viewer} lobbyId={lobby.id} limit={60} />
      </section>
    </div>
  );
}
