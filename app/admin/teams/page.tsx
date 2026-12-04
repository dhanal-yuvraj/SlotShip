import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import type { Prisma, TeamStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { SearchParams } from "@/lib/queries";
import { TEAM_STATUS_LABELS, isOneOf } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { TeamStatusPill } from "@/components/ui/Pills";
import { SlotMeter } from "@/components/teams/TeamCard";
import { TeamModeration } from "@/components/admin/TeamModeration";

export const metadata: Metadata = { title: "Teams & slots" };

const STATUSES = Object.keys(TEAM_STATUS_LABELS) as TeamStatus[];

export default async function AdminTeamsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 64) : "";
  const status = isOneOf(STATUSES, sp.status) ? sp.status : undefined;

  const where: Prisma.TeamWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
            { leader: { username: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const teams = await prisma.team.findMany({
    where,
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: 100,
    include: {
      leader: { select: { name: true, username: true, status: true } },
      lobby: { select: { name: true } },
      slots: {
        orderBy: { position: "asc" },
        select: { id: true, roleTitle: true, status: true, filledBy: { select: { username: true } } },
      },
      _count: { select: { members: true } },
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="meta">Moderation</p>
        <h1 className="text-3xl">Teams & slots</h1>
      </div>

      <form className="card grid gap-2 p-3 sm:grid-cols-[1fr_12rem_auto]" action="/admin/teams">
        <input name="q" defaultValue={q} placeholder="Search team, description or lead username" className="input h-9 text-sm" />
        <select name="status" defaultValue={status ?? ""} className="input h-9 py-0 text-sm">
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {TEAM_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-primary h-9">
          Filter
        </button>
      </form>

      <ul className="space-y-2">
        {teams.map((t) => {
          const open = t.slots.filter((s) => s.status === "OPEN").length;
          return (
            <li key={t.id} className="card p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/teams/${t.id}`} className="font-display text-lg font-bold tracking-display hover:underline">
                      {t.name}
                    </Link>
                    <TeamStatusPill status={t.status} />
                    {t.isFeatured ? <span className="pill border-signal text-signal">Pinned</span> : null}
                    {t.leader.status !== "ACTIVE" ? <span className="pill border-warn text-warn">Lead {t.leader.status}</span> : null}
                  </div>
                  <p className="meta mt-0.5">
                    {t.type === "HACKATHON" ? "Hackathon" : "Side project"}
                    {t.lobby ? ` · ${t.lobby.name}` : ""} · lead @{t.leader.username} · {t._count.members} members · posted{" "}
                    {formatDate(t.createdAt)}
                  </p>
                  <p className="mt-1 line-clamp-1 text-sm text-muted">{t.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <SlotMeter slots={t.slots} />
                    <span className="font-mono text-[11px] text-muted">
                      {open} open / {t.slots.length}:
                    </span>
                    {t.slots.map((s) => (
                      <span
                        key={s.id}
                        className={
                          s.status === "OPEN" ? "pill border-signal text-signal" : "pill border-go/30 bg-go-tint text-go"
                        }
                        title={s.filledBy ? `@${s.filledBy.username}` : undefined}
                      >
                        {s.roleTitle} · {s.status === "OPEN" ? "Open" : "Filled"}
                      </span>
                    ))}
                  </div>
                </div>
                <TeamModeration team={{ id: t.id, name: t.name, isFeatured: t.isFeatured, status: t.status }} />
              </div>
            </li>
          );
        })}
        {teams.length === 0 ? <li className="card px-4 py-10 text-center text-sm text-muted">No teams match.</li> : null}
      </ul>
    </div>
  );
}
