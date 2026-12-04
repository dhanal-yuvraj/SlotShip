import { prisma } from "./prisma";
import { availableBuilderWhere } from "./availability";
import { addDays, dayKey, lastNDayKeys, shortDayLabel } from "./time";

export type DailyPoint = { day: string; label: string; signups: number; teams: number; filled: number };

export type ActivityItem = {
  id: string;
  kind: "signup" | "team" | "filled";
  at: Date;
  title: string;
  href: string;
  meta: string;
};

/** Business KPIs straight from Postgres — no page-view data lives here. */
export async function getKpis() {
  const now = new Date();
  const [totalUsers, activeAvailable, totalTeams, openSlots, filledSlots, pendingRequests, totalVouches] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: availableBuilderWhere(now) }),
    prisma.team.count(),
    prisma.teamSlot.count({ where: { status: "OPEN" } }),
    prisma.teamSlot.count({ where: { status: "FILLED" } }),
    prisma.matchRequest.count({
      where: { status: "PENDING", OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    }),
    prisma.peerVouch.count(),
  ]);
  const totalSlots = openSlots + filledSlots;
  return {
    totalUsers,
    activeAvailable,
    totalTeams,
    openSlots,
    filledSlots,
    fillRate: totalSlots ? Math.round((filledSlots / totalSlots) * 1000) / 10 : 0,
    pendingRequests,
    totalVouches,
  };
}

export async function getDailySeries(days = 14): Promise<DailyPoint[]> {
  const since = addDays(new Date(), -(days + 1));
  const [users, teams, slots] = await Promise.all([
    prisma.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.team.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.teamSlot.findMany({ where: { filledAt: { gte: since } }, select: { filledAt: true } }),
  ]);
  const keys = lastNDayKeys(days);
  const series = new Map<string, DailyPoint>(
    keys.map((k) => [k, { day: k, label: shortDayLabel(k), signups: 0, teams: 0, filled: 0 }]),
  );
  for (const u of users) {
    const p = series.get(dayKey(u.createdAt));
    if (p) p.signups++;
  }
  for (const t of teams) {
    const p = series.get(dayKey(t.createdAt));
    if (p) p.teams++;
  }
  for (const s of slots) {
    if (!s.filledAt) continue;
    const p = series.get(dayKey(s.filledAt));
    if (p) p.filled++;
  }
  return keys.map((k) => series.get(k)!);
}

export async function getRecentActivity(limit = 14): Promise<ActivityItem[]> {
  const [users, teams, filled] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      select: { id: true, name: true, username: true, createdAt: true, city: true },
    }),
    prisma.team.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      select: { id: true, name: true, createdAt: true, type: true, leader: { select: { name: true } } },
    }),
    prisma.teamSlot.findMany({
      where: { status: "FILLED", filledAt: { not: null } },
      orderBy: { filledAt: "desc" },
      take: limit,
      select: {
        id: true,
        roleTitle: true,
        filledAt: true,
        filledBy: { select: { name: true } },
        team: { select: { id: true, name: true } },
      },
    }),
  ]);

  const items: ActivityItem[] = [
    ...users.map((u) => ({
      id: `u-${u.id}`,
      kind: "signup" as const,
      at: u.createdAt,
      title: `${u.name ?? u.username} signed up`,
      href: `/u/${u.username}`,
      meta: u.city ?? "",
    })),
    ...teams.map((t) => ({
      id: `t-${t.id}`,
      kind: "team" as const,
      at: t.createdAt,
      title: `${t.leader.name ?? "Someone"} posted ${t.name}`,
      href: `/teams/${t.id}`,
      meta: t.type === "HACKATHON" ? "Hackathon" : "Side project",
    })),
    ...filled.map((s) => ({
      id: `s-${s.id}`,
      kind: "filled" as const,
      at: s.filledAt!,
      title: `${s.filledBy?.name ?? "Offline teammate"} filled ${s.roleTitle} on ${s.team.name}`,
      href: `/teams/${s.team.id}`,
      meta: "Slot filled",
    })),
  ];
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}
