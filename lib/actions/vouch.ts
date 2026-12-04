"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { gateActiveUser } from "@/lib/session";
import { fail, ok, zodMessage, type ActionResult } from "@/lib/action-result";
import { VOUCH_OPTIONS, asTuple } from "@/lib/constants";

const vouchSchema = z.object({
  teamId: z.string().min(1),
  toUserId: z.string().min(1),
  badge: z.enum(asTuple(VOUCH_OPTIONS)),
});

/** 1-click peer vouch, only between teammates of a COMPLETED team. Clicking again removes it. */
export async function toggleVouch(input: z.input<typeof vouchSchema>): Promise<ActionResult<{ given: boolean }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const parsed = vouchSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { teamId, toUserId, badge } = parsed.data;
  const me = gate.user;

  if (toUserId === me.id) return fail("You can't vouch for yourself.");
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { status: true, members: { where: { userId: { in: [me.id, toUserId] } }, select: { userId: true } } },
  });
  if (!team) return fail("Team not found.");
  if (team.status !== "COMPLETED") return fail("Vouches unlock once the team is marked completed.");
  if (team.members.length !== 2) return fail("You can only vouch for your own teammates.");

  const key = { fromUserId_toUserId_teamId_badgeType: { fromUserId: me.id, toUserId, teamId, badgeType: badge } };
  const existing = await prisma.peerVouch.findUnique({ where: key });
  if (existing) {
    await prisma.peerVouch.delete({ where: key });
  } else {
    await prisma.peerVouch.create({ data: { fromUserId: me.id, toUserId, teamId, badgeType: badge } });
  }

  const target = await prisma.user.findUnique({ where: { id: toUserId }, select: { username: true } });
  revalidatePath(`/teams/${teamId}`);
  if (target) revalidatePath(`/u/${target.username}`);
  return ok({ given: !existing });
}
