import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MessageSquare, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getViewerContext, type SearchParams } from "@/lib/queries";
import { ROLE_LABELS, TEAM_TYPE_LABELS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/time";
import { absoluteUrl } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { Countdown } from "@/components/ui/Countdown";
import { FormSuccess } from "@/components/ui/EmptyState";
import { TeamStatusPill, VerifiedMark } from "@/components/ui/Pills";
import { ApplyProvider } from "@/components/teams/ApplyProvider";
import { SlotChip } from "@/components/teams/SlotChip";
import { ShareCardButton } from "@/components/teams/ShareCardButton";
import { SlotMeter, teamWhere } from "@/components/teams/TeamCard";
import { AddSlotForm, SlotRowActions, TeamStatusControls } from "@/components/teams/LeaderControls";
import { VouchPanel } from "@/components/teams/VouchPanel";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> };

async function loadTeam(id: string) {
  return prisma.team.findUnique({
    where: { id },
    include: {
      leader: { select: { id: true, name: true, username: true, image: true, isVerified: true, status: true } },
      lobby: { select: { id: true, name: true, slug: true, eventDate: true } },
      slots: {
        orderBy: { position: "asc" },
        include: { filledBy: { select: { id: true, name: true, username: true, image: true } } },
      },
      members: {
        orderBy: { joinedAt: "asc" },
        include: { user: { select: { id: true, name: true, username: true, image: true, headline: true } } },
      },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const team = await prisma.team.findUnique({
    where: { id },
    select: { name: true, description: true, slots: { select: { status: true } }, lobby: { select: { name: true } } },
  });
  if (!team) return { title: "Team not found" };
  const open = team.slots.filter((s) => s.status === "OPEN").length;
  const title = `${team.name} — ${open} open slot${open === 1 ? "" : "s"}`;
  const image = absoluteUrl(`/api/og/team/${id}`);
  return {
    title,
    description: team.description,
    openGraph: { title, description: team.description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description: team.description, images: [image] },
  };
}

export default async function TeamPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const [team, user] = await Promise.all([loadTeam(id), getCurrentUser()]);
  if (!team) notFound();

  const isLeader = user?.id === team.leaderId;
  const isMember = Boolean(user && team.members.some((m) => m.userId === user.id));
  const isAdmin = user?.role === "ADMIN";
  // Archived listings and banned leaders are hidden from everyone except the team and admins.
  if ((team.status === "ARCHIVED" || team.leader.status === "BANNED") && !isMember && !isAdmin) notFound();

  const [viewer, pendingApps, myVouches] = await Promise.all([
    getViewerContext(user),
    isLeader
      ? prisma.matchRequest.count({
          where: { status: "PENDING", type: "USER_APPLICATION", slot: { teamId: team.id } },
        })
      : Promise.resolve(0),
    user && isMember && team.status === "COMPLETED"
      ? prisma.peerVouch.findMany({
          where: { teamId: team.id, fromUserId: user.id },
          select: { toUserId: true, badgeType: true },
        })
      : Promise.resolve([]),
  ]);

  const open = team.slots.filter((s) => s.status === "OPEN").length;
  const deadline = team.deadline ?? team.lobby?.eventDate ?? null;
  const chipTeam = { id: team.id, name: team.name, leaderId: team.leaderId, status: team.status };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {sp.created === "1" && isLeader ? (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <FormSuccess message="Your slots are live. Drop the share card in your college or hackathon group chat." />
          <ShareCardButton teamId={team.id} teamName={team.name} openSlots={open} variant="secondary" />
        </div>
      ) : null}

      {/* Header */}
      <header className="border-b border-line pb-6">
        <p className="meta flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{TEAM_TYPE_LABELS[team.type]}</span>
          {team.lobby ? (
            <>
              <span aria-hidden>·</span>
              <Link href={`/lobbies/${team.lobby.slug}`} className="hover:text-ink">
                {team.lobby.name}
              </Link>
            </>
          ) : null}
          <TeamStatusPill status={team.status} />
          {team.isFeatured ? <span className="pill border-signal text-signal">Pinned</span> : null}
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl">{team.name}</h1>
        <p className="mt-2 max-w-2xl text-[15px] text-muted">{team.description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ShareCardButton teamId={team.id} teamName={team.name} openSlots={open} variant="secondary" />
          {isMember || isAdmin ? (
            <Link href={`/teams/${team.id}/chat`} className="btn-secondary btn-sm">
              <MessageSquare size={13} /> Team room
            </Link>
          ) : null}
          {isLeader ? (
            <>
              <Link href={`/teams/${team.id}/edit`} className="btn-ghost btn-sm">
                <Pencil size={13} /> Edit details
              </Link>
              {pendingApps > 0 ? (
                <Link href="/inbox" className="btn-primary btn-sm">
                  Review {pendingApps} application{pendingApps === 1 ? "" : "s"}
                </Link>
              ) : null}
            </>
          ) : null}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 pt-6 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-8">
          {/* Slots */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="section-title">Slots</h2>
              <span className="flex items-center gap-2 font-mono text-xs">
                <SlotMeter slots={team.slots} />
                <span className={open ? "text-signal" : "text-go"}>
                  {open} open / {team.slots.length}
                </span>
              </span>
            </div>
            <ApplyProvider viewer={viewer}>
              <ul className="card divide-y divide-line">
                {team.slots.map((slot) => (
                  <li key={slot.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <SlotChip slot={slot} team={chipTeam} size="md" />
                      <p className="meta">
                        {ROLE_LABELS[slot.role]}
                        {slot.requiredSkills.length ? ` · ${slot.requiredSkills.join(", ")}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {slot.filledBy ? (
                        <Link href={`/u/${slot.filledBy.username}`} className="flex items-center gap-2 text-sm hover:underline">
                          <Avatar name={slot.filledBy.name} image={slot.filledBy.image} size={24} />
                          {slot.filledBy.name ?? slot.filledBy.username}
                        </Link>
                      ) : slot.status === "FILLED" ? (
                        <span className="meta">Filled offline</span>
                      ) : null}
                      {isLeader && (team.status === "RECRUITING" || team.status === "FULL") ? (
                        <SlotRowActions
                          slotId={slot.id}
                          status={slot.status}
                          isOwnSlot={slot.filledByUserId === team.leaderId}
                        />
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </ApplyProvider>
            {isLeader && (team.status === "RECRUITING" || team.status === "FULL") ? (
              <div className="mt-3">
                <AddSlotForm teamId={team.id} />
              </div>
            ) : null}
          </section>

          {/* Vouches */}
          {isMember && team.status === "COMPLETED" && user ? (
            <VouchPanel
              teamId={team.id}
              given={myVouches}
              teammates={team.members
                .filter((m) => m.userId !== user.id)
                .map((m) => ({ ...m.user, roleTitle: m.roleTitle }))}
            />
          ) : null}

          {/* Roster */}
          <section>
            <h2 className="section-title mb-3">Roster</h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {team.members.map((m) => (
                <li key={m.id}>
                  <Link href={`/u/${m.user.username}`} className="card-interactive flex items-center gap-3 p-3">
                    <Avatar name={m.user.name} image={m.user.image} size={36} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-medium">
                        <span className="truncate">{m.user.name ?? m.user.username}</span>
                        {m.userId === team.leaderId ? <span className="pill border-ink text-ink">Lead</span> : null}
                      </p>
                      <p className="meta truncate">{m.roleTitle}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <dl className="card divide-y divide-line text-sm">
            {[
              ["Deadline", deadline ? <Countdown key="c" target={deadline} /> : <span key="r" className="text-muted">Rolling</span>],
              ["Date", deadline ? formatDateTime(deadline) : "—"],
              ["Where", teamWhere(team)],
              ["Posted", formatDate(team.createdAt)],
            ].map(([label, value]) => (
              <div key={label as string} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <dt className="meta">{label}</dt>
                <dd className="text-right font-mono text-[12px]">{value}</dd>
              </div>
            ))}
            {team.techStack.length ? (
              <div className="px-3 py-2.5">
                <dt className="meta mb-1.5">Stack</dt>
                <dd className="flex flex-wrap gap-1">
                  {team.techStack.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>

          <div>
            <p className="meta mb-2">Lead</p>
            <Link href={`/u/${team.leader.username}`} className="flex items-center gap-2 text-sm hover:underline">
              <Avatar name={team.leader.name} image={team.leader.image} size={28} />
              {team.leader.name ?? team.leader.username}
              {team.leader.isVerified ? <VerifiedMark /> : null}
            </Link>
          </div>

          <div>
            <p className="meta mb-2">Share card</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/og/team/${team.id}`}
              alt={`Share card for ${team.name}`}
              className="w-full rounded border border-line"
              loading="lazy"
              width={1200}
              height={630}
            />
            <a href={`/api/og/team/${team.id}`} download={`${team.name}-slotship.png`} className="meta mt-1 inline-block hover:text-ink">
              Download PNG
            </a>
          </div>

          {isLeader ? (
            <div>
              <p className="meta mb-2">Team status</p>
              <TeamStatusControls teamId={team.id} status={team.status} />
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
