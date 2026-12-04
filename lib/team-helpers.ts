import { prisma, type Tx } from "./prisma";

/** RECRUITING ⇄ FULL follows whether any slot is still open. COMPLETED/ARCHIVED are left alone. */
export async function syncTeamFullness(tx: Tx, teamId: string) {
  const team = await tx.team.findUnique({ where: { id: teamId }, select: { status: true } });
  if (!team || (team.status !== "RECRUITING" && team.status !== "FULL")) return;
  const open = await tx.teamSlot.count({ where: { teamId, status: "OPEN" } });
  const next = open > 0 ? "RECRUITING" : "FULL";
  if (next !== team.status) await tx.team.update({ where: { id: teamId }, data: { status: next } });
}

export async function getTeamMembership(teamId: string, userId: string) {
  return prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId } } });
}

/** Members can open the chat room; admins can read it for moderation. */
export async function canAccessTeamRoom(teamId: string, user: { id: string; role: string } | null) {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  return Boolean(await getTeamMembership(teamId, user.id));
}
