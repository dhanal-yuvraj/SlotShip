"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { gateActiveUser } from "@/lib/session";
import { fail, ok, zodMessage, type ActionResult } from "@/lib/action-result";
import { MAX_SLOTS, ROLE_OPTIONS, TEAM_LOCATION_OPTIONS, TEAM_TYPE_OPTIONS, asTuple } from "@/lib/constants";
import { normalizeTags } from "@/lib/utils";
import { syncTeamFullness } from "@/lib/team-helpers";
import { recalcShipScore } from "@/lib/ship-score";

const slotSchema = z.object({
  role: z.enum(asTuple(ROLE_OPTIONS)),
  roleTitle: z.string().trim().min(2, "Each slot needs a title.").max(40),
  requiredSkills: z.array(z.string()).max(6).default([]),
  fill: z.enum(["OPEN", "ME", "OFFLINE"]).default("OPEN"),
});

const detailsSchema = z.object({
  type: z.enum(asTuple(TEAM_TYPE_OPTIONS)),
  name: z.string().trim().min(3, "Team name is too short.").max(60),
  description: z.string().trim().min(10, "Describe what you're building in a sentence or two.").max(400),
  lobbyId: z.string().nullable().optional(),
  locationMode: z.enum(asTuple(TEAM_LOCATION_OPTIONS)),
  city: z.string().trim().max(48).optional(),
  college: z.string().trim().max(80).optional(),
  deadline: z.string().datetime().nullable().optional(),
  techStack: z.array(z.string()).max(12).default([]),
});

const createSchema = detailsSchema.extend({
  slots: z.array(slotSchema).min(1, "Add at least one slot.").max(MAX_SLOTS, `Up to ${MAX_SLOTS} slots per team.`),
});

export type CreateTeamInput = z.input<typeof createSchema>;
export type UpdateTeamInput = z.input<typeof detailsSchema> & { id: string };

async function validateDetails(d: z.output<typeof detailsSchema>) {
  if (d.locationMode === "CITY" && !d.city) return "Add the city for an in-city team.";
  if (d.locationMode === "SAME_COLLEGE" && !d.college) return "Add the college for a same-college team.";
  if (d.deadline && new Date(d.deadline).getTime() < Date.now()) return "The deadline is in the past.";
  if (d.lobbyId) {
    const lobby = await prisma.eventLobby.findFirst({ where: { id: d.lobbyId, isArchived: false }, select: { id: true } });
    if (!lobby) return "That event lobby is no longer active.";
  }
  return null;
}

function detailsData(d: z.output<typeof detailsSchema>) {
  return {
    type: d.type,
    name: d.name,
    description: d.description,
    lobbyId: d.lobbyId || null,
    locationMode: d.locationMode,
    city: d.city || null,
    college: d.locationMode === "SAME_COLLEGE" ? d.college || null : null,
    deadline: d.deadline ? new Date(d.deadline) : null,
    techStack: normalizeTags(d.techStack, 12),
  };
}

export async function createTeam(input: CreateTeamInput): Promise<ActionResult<{ id: string; openSlots: number }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const me = gate.user;

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  const detailError = await validateDetails(d);
  if (detailError) return fail(detailError);
  const openSlots = d.slots.filter((s) => s.fill === "OPEN").length;
  if (openSlots === 0) return fail("Mark at least one slot as open — that's what builders apply to.");
  const mine = d.slots.filter((s) => s.fill === "ME");
  if (mine.length > 1) return fail("You can only claim one slot yourself.");

  const team = await prisma.$transaction(async (tx) => {
    const created = await tx.team.create({ data: { ...detailsData(d), leaderId: me.id } });
    const now = new Date();
    for (const [position, s] of d.slots.entries()) {
      await tx.teamSlot.create({
        data: {
          teamId: created.id,
          role: s.role,
          roleTitle: s.roleTitle,
          requiredSkills: normalizeTags(s.requiredSkills, 6),
          status: s.fill === "OPEN" ? "OPEN" : "FILLED",
          filledByUserId: s.fill === "ME" ? me.id : null,
          filledAt: s.fill === "OPEN" ? null : now,
          position,
        },
      });
    }
    await tx.teamMember.create({
      data: { teamId: created.id, userId: me.id, roleTitle: mine[0]?.roleTitle ?? "Team Lead" },
    });
    await tx.teamMessage.create({
      data: { teamId: created.id, kind: "SYSTEM", body: `${me.name ?? me.username} created the team.` },
    });
    return created;
  });

  revalidatePath("/");
  revalidatePath("/teams");
  return ok({ id: team.id, openSlots });
}

export async function updateTeam(input: UpdateTeamInput): Promise<ActionResult<{ id: string }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const team = await prisma.team.findUnique({ where: { id: input.id }, select: { leaderId: true } });
  if (!team) return fail("Team not found.");
  if (team.leaderId !== gate.user.id) return fail("Only the team lead can edit this team.");

  const parsed = detailsSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const detailError = await validateDetails(parsed.data);
  if (detailError) return fail(detailError);

  await prisma.team.update({ where: { id: input.id }, data: detailsData(parsed.data) });
  revalidatePath(`/teams/${input.id}`);
  revalidatePath("/teams");
  return ok({ id: input.id });
}

type LeaderTeam = { id: string; leaderId: string; status: "RECRUITING" | "FULL" | "COMPLETED" | "ARCHIVED" };

async function leaderTeam(teamId: string, userId: string): Promise<{ team: LeaderTeam } | { error: string }> {
  const team = await prisma.team.findUnique({ where: { id: teamId }, select: { id: true, leaderId: true, status: true } });
  if (!team) return { error: "Team not found." };
  if (team.leaderId !== userId) return { error: "Only the team lead can do that." };
  return { team };
}

const addSlotSchema = slotSchema.omit({ fill: true }).extend({ teamId: z.string() });

export async function addSlot(input: z.input<typeof addSlotSchema>): Promise<ActionResult> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const parsed = addSlotSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  const res = await leaderTeam(d.teamId, gate.user.id);
  if ("error" in res) return fail(res.error);
  if (res.team.status === "COMPLETED" || res.team.status === "ARCHIVED") return fail("Reopen the team before adding slots.");

  const count = await prisma.teamSlot.count({ where: { teamId: d.teamId } });
  if (count >= MAX_SLOTS) return fail(`Teams can have up to ${MAX_SLOTS} slots.`);

  await prisma.$transaction(async (tx) => {
    await tx.teamSlot.create({
      data: {
        teamId: d.teamId,
        role: d.role,
        roleTitle: d.roleTitle,
        requiredSkills: normalizeTags(d.requiredSkills, 6),
        position: count,
      },
    });
    await syncTeamFullness(tx, d.teamId);
  });
  revalidatePath(`/teams/${d.teamId}`);
  revalidatePath("/");
  return ok();
}

export async function removeSlot(slotId: string): Promise<ActionResult> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const slot = await prisma.teamSlot.findUnique({ where: { id: slotId }, select: { teamId: true, status: true } });
  if (!slot) return fail("Slot not found.");
  const res = await leaderTeam(slot.teamId, gate.user.id);
  if ("error" in res) return fail(res.error);
  if (slot.status !== "OPEN") return fail("Only open slots can be removed. Reopen it first.");

  await prisma.$transaction(async (tx) => {
    await tx.teamSlot.delete({ where: { id: slotId } });
    await syncTeamFullness(tx, slot.teamId);
  });
  revalidatePath(`/teams/${slot.teamId}`);
  revalidatePath("/");
  return ok();
}

/** Frees a filled slot (e.g. a teammate dropped out). The person leaves the roster. */
export async function reopenSlot(slotId: string): Promise<ActionResult> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const slot = await prisma.teamSlot.findUnique({
    where: { id: slotId },
    select: { teamId: true, status: true, roleTitle: true, filledByUserId: true, filledBy: { select: { name: true } } },
  });
  if (!slot) return fail("Slot not found.");
  const res = await leaderTeam(slot.teamId, gate.user.id);
  if ("error" in res) return fail(res.error);
  if (slot.status !== "FILLED") return fail("This slot is already open.");
  if (slot.filledByUserId === gate.user.id) return fail("That's your own slot — you can't remove yourself as lead.");
  if (res.team.status === "COMPLETED" || res.team.status === "ARCHIVED") return fail("Reopen the team first.");

  await prisma.$transaction(async (tx) => {
    await tx.teamSlot.update({ where: { id: slotId }, data: { status: "OPEN", filledByUserId: null, filledAt: null } });
    if (slot.filledByUserId) {
      const stillFilling = await tx.teamSlot.count({ where: { teamId: slot.teamId, filledByUserId: slot.filledByUserId } });
      if (stillFilling === 0) {
        await tx.teamMember.deleteMany({ where: { teamId: slot.teamId, userId: slot.filledByUserId } });
      }
    }
    await tx.teamMessage.create({
      data: {
        teamId: slot.teamId,
        kind: "SYSTEM",
        body: `${slot.filledBy?.name ?? "A teammate"} left the ${slot.roleTitle} slot. It's open again.`,
      },
    });
    await syncTeamFullness(tx, slot.teamId);
  });
  revalidatePath(`/teams/${slot.teamId}`);
  revalidatePath("/");
  return ok();
}

export async function setTeamStatus(
  teamId: string,
  status: "COMPLETED" | "ARCHIVED" | "RECRUITING",
): Promise<ActionResult> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const res = await leaderTeam(teamId, gate.user.id);
  if ("error" in res) return fail(res.error);

  const members = await prisma.teamMember.findMany({ where: { teamId }, select: { userId: true } });

  await prisma.$transaction(async (tx) => {
    if (status === "RECRUITING") {
      const open = await tx.teamSlot.count({ where: { teamId, status: "OPEN" } });
      await tx.team.update({ where: { id: teamId }, data: { status: open ? "RECRUITING" : "FULL", completedAt: null } });
      await tx.teamMessage.create({ data: { teamId, kind: "SYSTEM", body: "The team was reopened." } });
    } else {
      await tx.team.update({
        where: { id: teamId },
        data: { status, completedAt: status === "COMPLETED" ? new Date() : null },
      });
      await tx.matchRequest.updateMany({
        where: { status: "PENDING", slot: { teamId } },
        data: { status: "DECLINED", respondedAt: new Date() },
      });
      await tx.teamMessage.create({
        data: {
          teamId,
          kind: "SYSTEM",
          body:
            status === "COMPLETED"
              ? "Marked as completed. Shipped! Leave peer vouches for each other."
              : "The team was archived and removed from the board.",
        },
      });
    }
    for (const m of members) await recalcShipScore(m.userId, tx);
  });

  revalidatePath(`/teams/${teamId}`);
  revalidatePath(`/teams/${teamId}/chat`);
  revalidatePath("/");
  return ok();
}
