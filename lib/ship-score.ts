import { prisma, type Tx } from "./prisma";

/**
 * Ship Score = completed hackathons/projects the builder was on + their own projects with a live URL.
 * Kept as a stored column so the directory can sort by it cheaply.
 */
export async function recalcShipScore(userId: string, tx: Tx = prisma) {
  const [completedTeams, shippedProjects] = await Promise.all([
    tx.teamMember.count({ where: { userId, team: { status: "COMPLETED" } } }),
    tx.project.count({ where: { userId, liveUrl: { not: null } } }),
  ]);
  const shipScore = completedTeams + shippedProjects;
  await tx.user.update({ where: { id: userId }, data: { shipScore } });
  return { shipScore, completedTeams, shippedProjects };
}
