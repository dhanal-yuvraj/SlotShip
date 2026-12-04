"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { gateActiveUser } from "@/lib/session";
import { fail, ok, zodMessage, type ActionResult } from "@/lib/action-result";
import { INVITE_TTL_HOURS, PITCH_MAX } from "@/lib/constants";
import { addHours } from "@/lib/time";
import { syncTeamFullness } from "@/lib/team-helpers";

const applySchema = z.object({
  slotId: z.string().min(1),
  pitch: z.string().trim().min(10, "Write a short pitch (at least 10 characters).").max(PITCH_MAX),
  pinnedProjectId: z.string().nullable().optional(),
});

/** User → Team: apply to an open slot with a pinned proof-of-work project. */
export async function applyToSlot(input: z.input<typeof applySchema>): Promise<ActionResult<{ teamId: string }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const me = gate.user;
  const parsed = applySchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { slotId, pitch, pinnedProjectId } = parsed.data;

  const slot = await prisma.teamSlot.findUnique({
    where: { id: slotId },
    select: { id: true, status: true, team: { select: { id: true, status: true, leaderId: true } } },
  });
  if (!slot) return fail("This slot no longer exists.");
  if (slot.status !== "OPEN" || slot.team.status !== "RECRUITING") return fail("This slot was just filled.");
  if (slot.team.leaderId === me.id) return fail("You lead this team.");

  const [member, existing] = await Promise.all([
    prisma.teamMember.findUnique({ where: { teamId_userId: { teamId: slot.team.id, userId: me.id } } }),
    prisma.matchRequest.findFirst({ where: { slotId, userId: me.id, status: "PENDING" }, select: { id: true } }),
  ]);
  if (member) return fail("You're already on this team.");
  if (existing) return fail("You already have a pending request for this slot. Check your inbox.");

  if (pinnedProjectId) {
    const own = await prisma.project.findFirst({ where: { id: pinnedProjectId, userId: me.id }, select: { id: true } });
    if (!own) return fail("Pick one of your own projects.");
  }

  await prisma.matchRequest.create({
    data: {
      type: "USER_APPLICATION",
      slotId,
      userId: me.id,
      senderId: me.id,
      pitchMessage: pitch,
      pinnedProjectId: pinnedProjectId || null,
    },
  });
  revalidatePath("/inbox");
  revalidatePath(`/teams/${slot.team.id}`);
  return ok({ teamId: slot.team.id });
}

const inviteSchema = z.object({
  slotId: z.string().min(1),
  builderId: z.string().min(1),
  message: z.string().trim().min(10, "Add a short note (at least 10 characters).").max(PITCH_MAX),
});

/** Team → User: a lead invites an available builder to a specific open slot. Expires in 24h. */
export async function inviteBuilder(input: z.input<typeof inviteSchema>): Promise<ActionResult<{ expiresAt: string }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const me = gate.user;
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { slotId, builderId, message } = parsed.data;

  if (builderId === me.id) return fail("You can't invite yourself.");

  const [slot, builder] = await Promise.all([
    prisma.teamSlot.findUnique({
      where: { id: slotId },
      select: { status: true, team: { select: { id: true, status: true, leaderId: true } } },
    }),
    prisma.user.findUnique({ where: { id: builderId }, select: { id: true, status: true } }),
  ]);
  if (!slot) return fail("Slot not found.");
  if (slot.team.leaderId !== me.id) return fail("Only the team lead can send invites for this slot.");
  if (slot.status !== "OPEN" || slot.team.status !== "RECRUITING") return fail("This slot isn't open anymore.");
  if (!builder || builder.status !== "ACTIVE") return fail("This builder isn't available.");

  const [member, existing] = await Promise.all([
    prisma.teamMember.findUnique({ where: { teamId_userId: { teamId: slot.team.id, userId: builderId } } }),
    prisma.matchRequest.findFirst({
      where: {
        slotId,
        userId: builderId,
        status: "PENDING",
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: { type: true },
    }),
  ]);
  if (member) return fail("They're already on your team.");
  if (existing) {
    return fail(
      existing.type === "USER_APPLICATION"
        ? "They've already applied to this slot — accept it from your inbox."
        : "You already have a pending invite out to them for this slot.",
    );
  }

  const expiresAt = addHours(new Date(), INVITE_TTL_HOURS);
  await prisma.matchRequest.create({
    data: { type: "TEAM_INVITE", slotId, userId: builderId, senderId: me.id, pitchMessage: message, expiresAt },
  });
  revalidatePath("/inbox");
  return ok({ expiresAt: expiresAt.toISOString() });
}

const respondSchema = z.object({ requestId: z.string().min(1), decision: z.enum(["ACCEPT", "DECLINE"]) });

/**
 * Accepting an application (by the lead) or an invite (by the builder) fills the slot, adds the
 * builder to the roster, declines competing requests and unlocks the team room.
 */
export async function respondToRequest(
  input: z.input<typeof respondSchema>,
): Promise<ActionResult<{ teamId: string; accepted: boolean; slotTitle: string }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const me = gate.user;
  const parsed = respondSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { requestId, decision } = parsed.data;

  const req = await prisma.matchRequest.findUnique({
    where: { id: requestId },
    include: {
      user: { select: { id: true, name: true, username: true, status: true } },
      slot: { include: { team: { select: { id: true, leaderId: true, status: true } } } },
    },
  });
  if (!req) return fail("Request not found.");

  const team = req.slot.team;
  const canRespond =
    (req.type === "USER_APPLICATION" && team.leaderId === me.id) || (req.type === "TEAM_INVITE" && req.userId === me.id);
  if (!canRespond) return fail("You can't respond to this request.");
  if (req.status !== "PENDING") return fail(`This request is already ${req.status.toLowerCase()}.`);

  if (req.expiresAt && req.expiresAt.getTime() < Date.now()) {
    await prisma.matchRequest.update({ where: { id: requestId }, data: { status: "EXPIRED" } });
    revalidatePath("/inbox");
    return fail("This invite expired.");
  }

  if (decision === "DECLINE") {
    await prisma.matchRequest.update({ where: { id: requestId }, data: { status: "DECLINED", respondedAt: new Date() } });
    revalidatePath("/inbox");
    return ok({ teamId: team.id, accepted: false, slotTitle: req.slot.roleTitle });
  }

  if (req.user.status !== "ACTIVE") return fail("This builder's account isn't active.");
  if (team.status !== "RECRUITING") return fail("This team isn't recruiting anymore.");

  try {
    await prisma.$transaction(async (tx) => {
      // Conditional update guards against two accepts racing for the same slot.
      const claimed = await tx.teamSlot.updateMany({
        where: { id: req.slotId, status: "OPEN" },
        data: { status: "FILLED", filledByUserId: req.userId, filledAt: new Date() },
      });
      if (claimed.count === 0) throw new Error("SLOT_TAKEN");

      const existingMember = await tx.teamMember.findUnique({
        where: { teamId_userId: { teamId: team.id, userId: req.userId } },
      });
      if (existingMember) throw new Error("ALREADY_MEMBER");

      await tx.teamMember.create({ data: { teamId: team.id, userId: req.userId, roleTitle: req.slot.roleTitle } });
      await tx.matchRequest.update({ where: { id: requestId }, data: { status: "ACCEPTED", respondedAt: new Date() } });
      await tx.matchRequest.updateMany({
        where: {
          status: "PENDING",
          id: { not: requestId },
          OR: [{ slotId: req.slotId }, { userId: req.userId, slot: { teamId: team.id } }],
        },
        data: { status: "DECLINED", respondedAt: new Date() },
      });
      await tx.teamMessage.create({
        data: {
          teamId: team.id,
          kind: "SYSTEM",
          body: `${req.user.name ?? req.user.username} joined as ${req.slot.roleTitle}.`,
        },
      });
      await syncTeamFullness(tx, team.id);
    });
  } catch (err) {
    if (err instanceof Error && err.message === "SLOT_TAKEN") {
      await prisma.matchRequest.update({ where: { id: requestId }, data: { status: "DECLINED", respondedAt: new Date() } });
      revalidatePath("/inbox");
      return fail("Someone else just filled this slot.");
    }
    if (err instanceof Error && err.message === "ALREADY_MEMBER") return fail("They're already on this team.");
    throw err;
  }

  revalidatePath("/inbox");
  revalidatePath(`/teams/${team.id}`);
  revalidatePath("/");
  return ok({ teamId: team.id, accepted: true, slotTitle: req.slot.roleTitle });
}

/** The sender pulls back a pending application or invite. */
export async function withdrawRequest(requestId: string): Promise<ActionResult> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const { count } = await prisma.matchRequest.deleteMany({
    where: { id: requestId, senderId: gate.user.id, status: "PENDING" },
  });
  if (!count) return fail("Nothing to withdraw.");
  revalidatePath("/inbox");
  return ok();
}
