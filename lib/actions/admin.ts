"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { gateAdmin } from "@/lib/session";
import { fail, ok, zodMessage, type ActionResult } from "@/lib/action-result";
import { LOCATION_OPTIONS, asTuple } from "@/lib/constants";
import { slugify, normalizeUrl } from "@/lib/utils";
import { syncTeamFullness } from "@/lib/team-helpers";

// Every action re-checks ADMIN on the server — the UI hiding buttons is not the security boundary.

function revalidateAdmin() {
  revalidatePath("/admin", "layout");
}

// ─── Users ──────────────────────────────────────────────────────────────────

export async function setUserVerified(userId: string, value: boolean): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  const user = await prisma.user.update({ where: { id: userId }, data: { isVerified: value }, select: { username: true } });
  revalidateAdmin();
  revalidatePath(`/u/${user.username}`);
  return ok();
}

export async function setUserRole(userId: string, role: "USER" | "ADMIN"): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  if (userId === gate.user.id) return fail("You can't change your own admin role.");
  if (role !== "USER" && role !== "ADMIN") return fail("Invalid role.");
  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidateAdmin();
  return ok();
}

export async function setUserStatus(userId: string, status: "ACTIVE" | "SUSPENDED" | "BANNED"): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  if (userId === gate.user.id) return fail("You can't change your own status.");
  if (!["ACTIVE", "SUSPENDED", "BANNED"].includes(status)) return fail("Invalid status.");

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { status } });
    if (status !== "ACTIVE") {
      // Pull their pending requests so they don't sit in other people's inboxes.
      await tx.matchRequest.updateMany({
        where: { status: "PENDING", OR: [{ userId }, { senderId: userId }] },
        data: { status: "DECLINED", respondedAt: new Date() },
      });
    }
  });
  revalidateAdmin();
  revalidatePath("/");
  return ok();
}

export async function deleteUser(userId: string, confirmUsername: string): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  if (userId === gate.user.id) return fail("You can't delete your own account from here.");

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true } });
  if (!user) return fail("User not found.");
  if (user.username !== confirmUsername.trim()) return fail("Type the exact username to confirm.");

  await prisma.$transaction(async (tx) => {
    // Re-open slots they filled on other people's teams before the cascade removes them from rosters.
    const filled = await tx.teamSlot.findMany({
      where: { filledByUserId: userId, team: { leaderId: { not: userId } } },
      select: { id: true, teamId: true },
    });
    await tx.teamSlot.updateMany({
      where: { id: { in: filled.map((s) => s.id) } },
      data: { status: "OPEN", filledByUserId: null, filledAt: null },
    });
    await tx.user.delete({ where: { id: userId } });
    for (const teamId of new Set<string>(filled.map((s) => s.teamId))) await syncTeamFullness(tx, teamId);
  });
  revalidateAdmin();
  revalidatePath("/");
  return ok();
}

// ─── Teams ──────────────────────────────────────────────────────────────────

export async function setTeamFeatured(teamId: string, value: boolean): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  await prisma.team.update({ where: { id: teamId }, data: { isFeatured: value } });
  revalidateAdmin();
  revalidatePath("/");
  revalidatePath("/teams");
  return ok();
}

/** Close a listing (spam, stale) or restore it. */
export async function setTeamListingState(teamId: string, state: "ARCHIVED" | "RESTORE"): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);

  await prisma.$transaction(async (tx) => {
    if (state === "ARCHIVED") {
      await tx.team.update({ where: { id: teamId }, data: { status: "ARCHIVED", isFeatured: false } });
      await tx.matchRequest.updateMany({
        where: { status: "PENDING", slot: { teamId } },
        data: { status: "DECLINED", respondedAt: new Date() },
      });
      await tx.teamMessage.create({
        data: { teamId, kind: "SYSTEM", body: "This listing was closed by a moderator." },
      });
    } else {
      const open = await tx.teamSlot.count({ where: { teamId, status: "OPEN" } });
      await tx.team.update({ where: { id: teamId }, data: { status: open ? "RECRUITING" : "FULL" } });
    }
  });
  revalidateAdmin();
  revalidatePath("/");
  revalidatePath(`/teams/${teamId}`);
  return ok();
}

export async function deleteTeam(teamId: string): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  await prisma.team.delete({ where: { id: teamId } });
  revalidateAdmin();
  revalidatePath("/");
  revalidatePath("/teams");
  return ok();
}

// ─── Lobbies ────────────────────────────────────────────────────────────────

const lobbySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(3, "Name is too short.").max(80),
  slug: z.string().trim().max(48).optional(),
  description: z.string().trim().min(10, "Add a short description.").max(500),
  eventDate: z.string().datetime().nullable().optional(),
  mode: z.enum(asTuple(LOCATION_OPTIONS)),
  location: z.string().trim().max(80).optional(),
  websiteUrl: z.string().trim().max(200).optional(),
  isFeatured: z.boolean().default(false),
});

export type LobbyInput = z.input<typeof lobbySchema>;

export async function saveLobby(input: LobbyInput): Promise<ActionResult<{ id: string }>> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  const parsed = lobbySchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  const slug = slugify(d.slug || d.name);
  if (!slug) return fail("Couldn't build a URL slug from that name.");
  const data = {
    name: d.name,
    slug,
    description: d.description,
    eventDate: d.eventDate ? new Date(d.eventDate) : null,
    mode: d.mode,
    location: d.location || null,
    websiteUrl: normalizeUrl(d.websiteUrl),
    isFeatured: d.isFeatured,
  };

  try {
    const lobby = d.id
      ? await prisma.eventLobby.update({ where: { id: d.id }, data })
      : await prisma.eventLobby.create({ data });
    revalidateAdmin();
    revalidatePath("/lobbies");
    revalidatePath(`/lobbies/${lobby.slug}`);
    return ok({ id: lobby.id });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return fail("Another lobby already uses that slug.");
    }
    throw err;
  }
}

export async function setLobbyFlag(lobbyId: string, flag: "isFeatured" | "isArchived", value: boolean): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  if (flag !== "isFeatured" && flag !== "isArchived") return fail("Invalid flag.");
  const lobby = await prisma.eventLobby.update({
    where: { id: lobbyId },
    data: flag === "isArchived" ? { isArchived: value, ...(value ? { isFeatured: false } : {}) } : { isFeatured: value },
  });
  revalidateAdmin();
  revalidatePath("/lobbies");
  revalidatePath(`/lobbies/${lobby.slug}`);
  return ok();
}

export async function deleteLobby(lobbyId: string): Promise<ActionResult> {
  const gate = await gateAdmin();
  if (gate.error !== undefined) return fail(gate.error);
  if (typeof lobbyId !== "string" || !lobbyId.trim()) return fail("Invalid lobby.");

  const lobby = await prisma.eventLobby.delete({
    where: { id: lobbyId },
    select: { slug: true },
  });
  revalidateAdmin();
  revalidatePath("/lobbies");
  revalidatePath(`/lobbies/${lobby.slug}`);
  return ok();
}
