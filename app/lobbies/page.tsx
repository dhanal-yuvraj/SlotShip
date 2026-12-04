import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { availableBuilderWhere } from "@/lib/availability";
import { LOCATION_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Countdown } from "@/components/ui/Countdown";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Event Lobbies" };
export const dynamic = "force-dynamic";

export default async function LobbiesPage() {
  const lobbies = await prisma.eventLobby.findMany({
    where: { isArchived: false },
    orderBy: [{ isFeatured: "desc" }, { eventDate: { sort: "asc", nulls: "last" } }],
    include: {
      _count: {
        select: {
          teams: { where: { status: "RECRUITING", leader: { status: "ACTIVE" } } },
          builders: { where: availableBuilderWhere() },
        },
      },
    },
  });
  const openSlots = await prisma.teamSlot.findMany({
    where: {
      status: "OPEN",
      team: { status: "RECRUITING", leader: { status: "ACTIVE" }, lobbyId: { in: lobbies.map((l) => l.id) } },
    },
    select: { team: { select: { lobbyId: true } } },
  });
  const slotsByLobby = new Map<string, number>();
  for (const s of openSlots) {
    const lobbyId = s.team.lobbyId;
    if (lobbyId) slotsByLobby.set(lobbyId, (slotsByLobby.get(lobbyId) ?? 0) + 1);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <p className="meta">Lobbies</p>
      <h1 className="text-3xl">Event lobbies</h1>
      <p className="mb-6 mt-1 max-w-2xl text-sm text-muted">
        One page per hackathon or build sprint: every team still recruiting for it, plus solo builders looking for one.
      </p>

      {lobbies.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {lobbies.map((l) => (
            <li key={l.id}>
              <Link href={`/lobbies/${l.slug}`} className={cn("card-interactive flex h-full flex-col p-5", l.isFeatured && "border-ink")}>
                <div className="flex items-center justify-between gap-2">
                  <p className="meta">
                    {LOCATION_LABELS[l.mode]}
                    {l.location ? ` · ${l.location}` : ""}
                  </p>
                  {l.isFeatured ? <span className="pill border-signal text-signal">Featured</span> : null}
                </div>
                <h2 className="mt-2 text-xl">{l.name}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{l.description}</p>
                <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3 font-mono text-[12px]">
                  <div>
                    <dt className="meta">Starts</dt>
                    <dd className="mt-0.5">
                      {l.eventDate ? <Countdown target={l.eventDate} suffix="" /> : <span className="text-muted">Ongoing</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="meta">Open slots</dt>
                    <dd className="mt-0.5 text-signal">{slotsByLobby.get(l.id) ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="meta">Solo builders</dt>
                    <dd className="mt-0.5">{l._count.builders}</dd>
                  </div>
                </dl>
                {l.eventDate ? <p className="meta mt-2">{formatDate(l.eventDate)}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No live lobbies" body="Admins can create lobbies for upcoming hackathons from the dashboard." />
      )}
    </div>
  );
}
