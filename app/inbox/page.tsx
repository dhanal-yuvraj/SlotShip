import Link from "next/link";
import type { Metadata } from "next";
import { ExternalLink, MessageSquare } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { expireStaleRequests, receivedRequestsWhere, type SearchParams } from "@/lib/queries";
import { ROLE_LABELS } from "@/lib/constants";
import { relativeTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { Countdown } from "@/components/ui/Countdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { MatchStatusPill, TeamStatusPill, VerifiedMark } from "@/components/ui/Pills";
import { RespondButtons, WithdrawButton } from "@/components/inbox/RequestActions";

export const metadata: Metadata = { title: "Inbox" };
export const dynamic = "force-dynamic";

const requestInclude = {
  user: {
    select: {
      id: true,
      name: true,
      username: true,
      image: true,
      headline: true,
      primaryRole: true,
      shipScore: true,
      isVerified: true,
    },
  },
  sender: { select: { id: true, name: true, username: true, image: true } },
  pinnedProject: { select: { id: true, title: true, description: true, liveUrl: true, repoUrl: true } },
  slot: {
    select: {
      id: true,
      role: true,
      roleTitle: true,
      team: { select: { id: true, name: true, leaderId: true, lobby: { select: { name: true } } } },
    },
  },
} satisfies Prisma.MatchRequestInclude;

type RequestRow = Prisma.MatchRequestGetPayload<{ include: typeof requestInclude }>;

const TABS = [
  { key: "received", label: "Received" },
  { key: "sent", label: "Sent" },
  { key: "teams", label: "My teams" },
] as const;

export default async function InboxPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireUser("/inbox");
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "received";

  await expireStaleRequests();

  const [received, sent, memberships] = await Promise.all([
    prisma.matchRequest.findMany({
      where: receivedRequestsWhere(user.id),
      include: requestInclude,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 60,
    }),
    prisma.matchRequest.findMany({
      where: { senderId: user.id },
      include: requestInclude,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 60,
    }),
    prisma.teamMember.findMany({
      where: { userId: user.id },
      orderBy: { joinedAt: "desc" },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            status: true,
            leaderId: true,
            slots: { select: { status: true } },
            _count: { select: { messages: true } },
          },
        },
      },
    }),
  ]);

  const pendingReceived = received.filter((r) => r.status === "PENDING").length;
  const pendingSent = sent.filter((r) => r.status === "PENDING").length;
  const counts: Record<(typeof TABS)[number]["key"], number> = {
    received: pendingReceived,
    sent: pendingSent,
    teams: memberships.length,
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <p className="meta">Matching</p>
      <h1 className="text-3xl">Inbox</h1>
      <p className="mt-1 text-sm text-muted">
        Applications to your teams, invites to you, and everything you&apos;ve sent. Invites expire after 24 hours.
      </p>

      <nav className="mt-6 flex gap-1 border-b border-line" aria-label="Inbox sections">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "received" ? "/inbox" : `/inbox?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm",
              tab === t.key ? "border-signal font-medium text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {t.label}
            {counts[t.key] ? <span className="ml-1.5 font-mono text-xs text-muted">{counts[t.key]}</span> : null}
          </Link>
        ))}
      </nav>

      <div className="mt-5">
        {tab === "received" ? (
          received.length ? (
            <ul className="space-y-3">
              {received.map((r) => (
                <ReceivedItem key={r.id} r={r} />
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Nothing received yet"
              body="Set your availability so teams can invite you, or post a team so builders can apply."
              action={{ href: "/settings/profile#availability", label: "Set availability" }}
            />
          )
        ) : null}

        {tab === "sent" ? (
          sent.length ? (
            <ul className="space-y-3">
              {sent.map((r) => (
                <SentItem key={r.id} r={r} />
              ))}
            </ul>
          ) : (
            <EmptyState
              title="You haven't sent anything"
              body="Tap an open slot on the board to apply, or invite an available builder to your team."
              action={{ href: "/teams", label: "Browse open slots" }}
            />
          )
        ) : null}

        {tab === "teams" ? (
          memberships.length ? (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {memberships.map((m) => {
                const open = m.team.slots.filter((s) => s.status === "OPEN").length;
                return (
                  <li key={m.id} className="card flex flex-col gap-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/teams/${m.team.id}`} className="font-display text-lg font-bold tracking-display hover:underline">
                          {m.team.name}
                        </Link>
                        <p className="meta">
                          {m.team.leaderId === user.id ? "Lead · " : ""}
                          {m.roleTitle}
                        </p>
                      </div>
                      <TeamStatusPill status={m.team.status} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-muted">
                        {open} open / {m.team.slots.length} · {m.team._count.messages} msgs
                      </span>
                      <Link href={`/teams/${m.team.id}/chat`} className="btn-secondary btn-sm">
                        <MessageSquare size={13} /> Team room
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="Not on any team yet" body="Once an application or invite is accepted, the team shows up here." />
          )
        ) : null}
      </div>
    </div>
  );
}

function PinnedProject({ project }: { project: RequestRow["pinnedProject"] }) {
  if (!project) return null;
  const href = project.liveUrl ?? project.repoUrl;
  return (
    <div className="mt-2 rounded border border-line bg-canvas px-3 py-2">
      <p className="meta">Pinned proof of work</p>
      <p className="text-sm">
        {href ? (
          <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium hover:underline">
            {project.title} <ExternalLink size={12} />
          </a>
        ) : (
          <span className="font-medium">{project.title}</span>
        )}
        <span className="text-muted"> — {project.description}</span>
      </p>
    </div>
  );
}

function Expiry({ r }: { r: RequestRow }) {
  if (r.status !== "PENDING" || !r.expiresAt) return null;
  return (
    <span className="font-mono text-[11px]">
      Expires in <Countdown target={r.expiresAt} suffix="" endedLabel="now" className="text-[11px]" />
    </span>
  );
}

function ReceivedItem({ r }: { r: RequestRow }) {
  const team = r.slot.team;
  const isApplication = r.type === "USER_APPLICATION";
  return (
    <li className={cn("card p-4", r.status === "PENDING" && "border-ink")}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="meta flex flex-wrap items-center gap-2">
            <span className={isApplication ? "text-ink" : "text-signal"}>{isApplication ? "Application" : "Invite"}</span>
            <span>{relativeTime(r.createdAt)}</span>
            <MatchStatusPill status={r.status} />
            <Expiry r={r} />
          </p>
          {isApplication ? (
            <div className="mt-2 flex items-start gap-3">
              <Avatar name={r.user.name} image={r.user.image} size={36} />
              <div className="min-w-0">
                <p className="text-[15px]">
                  <Link href={`/u/${r.user.username}`} className="font-medium hover:underline">
                    {r.user.name ?? r.user.username}
                  </Link>{" "}
                  {r.user.isVerified ? <VerifiedMark size={13} /> : null} applied for{" "}
                  <span className="font-mono text-[13px] uppercase">{r.slot.roleTitle}</span> on{" "}
                  <Link href={`/teams/${team.id}`} className="font-medium hover:underline">
                    {team.name}
                  </Link>
                </p>
                <p className="meta mt-0.5">
                  {r.user.primaryRole ? ROLE_LABELS[r.user.primaryRole] : "Builder"} · Ship score {r.user.shipScore}
                  {r.user.headline ? ` · ${r.user.headline}` : ""}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-2 flex items-start gap-3">
              <Avatar name={r.sender.name} image={r.sender.image} size={36} />
              <p className="text-[15px]">
                <Link href={`/u/${r.sender.username}`} className="font-medium hover:underline">
                  {r.sender.name ?? r.sender.username}
                </Link>{" "}
                invited you to the <span className="font-mono text-[13px] uppercase">{r.slot.roleTitle}</span> slot on{" "}
                <Link href={`/teams/${team.id}`} className="font-medium hover:underline">
                  {team.name}
                </Link>
                {team.lobby ? <span className="text-muted"> · {team.lobby.name}</span> : null}
              </p>
            </div>
          )}
          <blockquote className="mt-3 border-l-2 border-signal pl-3 text-sm">{r.pitchMessage}</blockquote>
          <PinnedProject project={r.pinnedProject} />
        </div>
        {r.status === "PENDING" ? (
          <RespondButtons requestId={r.id} type={r.type} role={r.slot.role} />
        ) : r.status === "ACCEPTED" ? (
          <Link href={`/teams/${team.id}/chat`} className="btn-secondary btn-sm self-start">
            <MessageSquare size={13} /> Team room
          </Link>
        ) : null}
      </div>
    </li>
  );
}

function SentItem({ r }: { r: RequestRow }) {
  const team = r.slot.team;
  const isApplication = r.type === "USER_APPLICATION";
  return (
    <li className="card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="meta flex flex-wrap items-center gap-2">
            <span>{isApplication ? "Your application" : "Your invite"}</span>
            <span>{relativeTime(r.createdAt)}</span>
            <MatchStatusPill status={r.status} />
            <Expiry r={r} />
          </p>
          <p className="mt-2 text-[15px]">
            {isApplication ? (
              <>You applied for </>
            ) : (
              <>
                You invited{" "}
                <Link href={`/u/${r.user.username}`} className="font-medium hover:underline">
                  {r.user.name ?? r.user.username}
                </Link>{" "}
                to{" "}
              </>
            )}
            <span className="font-mono text-[13px] uppercase">{r.slot.roleTitle}</span> on{" "}
            <Link href={`/teams/${team.id}`} className="font-medium hover:underline">
              {team.name}
            </Link>
          </p>
          <blockquote className="mt-2 border-l-2 border-line pl-3 text-sm text-muted">{r.pitchMessage}</blockquote>
          <PinnedProject project={r.pinnedProject} />
        </div>
        {r.status === "PENDING" ? (
          <WithdrawButton requestId={r.id} />
        ) : r.status === "ACCEPTED" ? (
          <Link href={`/teams/${team.id}/chat`} className="btn-secondary btn-sm self-start">
            <MessageSquare size={13} /> Team room
          </Link>
        ) : null}
      </div>
    </li>
  );
}
