"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { gateActiveUser } from "@/lib/session";
import { fail, ok, zodMessage, type ActionResult } from "@/lib/action-result";
import {
  asTuple,
  AVAILABILITY_OPTIONS,
  AVAILABILITY_TTL_DAYS,
  COMMITMENT_OPTIONS,
  LOCATION_OPTIONS,
  ROLE_OPTIONS,
} from "@/lib/constants";
import { addDays } from "@/lib/time";
import { normalizeTags, normalizeUrl } from "@/lib/utils";
import { USERNAME_PATTERN, isReservedUsername } from "@/lib/username";
import { recalcShipScore } from "@/lib/ship-score";
import { syncTopRepos } from "@/lib/github";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const roleEnum = z.enum(asTuple(ROLE_OPTIONS));

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(60),
  username: z.string().trim().toLowerCase().regex(USERNAME_PATTERN, "3-24 chars: lowercase letters, numbers, dashes."),
  headline: optionalText(90),
  bio: optionalText(400),
  college: optionalText(80),
  city: optionalText(48),
  primaryRole: roleEnum.nullable().optional(),
  secondaryRoles: z.array(roleEnum).max(3).default([]),
  skills: z.array(z.string()).max(20).default([]),
  githubUsername: optionalText(39),
  portfolioUrl: optionalText(200),
  linkedinUrl: optionalText(200),
});

export type ProfileInput = z.input<typeof profileSchema>;

export async function updateProfile(input: ProfileInput): Promise<ActionResult<{ username: string }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const me = gate.user;

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  if (d.username !== me.username) {
    if (isReservedUsername(d.username)) return fail("That username is reserved.");
    const taken = await prisma.user.findUnique({ where: { username: d.username }, select: { id: true } });
    if (taken) return fail("That username is taken.");
  }

  const github = d.githubUsername?.replace(/^@/, "").replace(/^https?:\/\/github\.com\//i, "").split("/")[0] || null;
  const primaryRole = d.primaryRole ?? null;
  const secondaryRoles = d.secondaryRoles.filter((r) => r !== primaryRole);

  await prisma.user.update({
    where: { id: me.id },
    data: {
      name: d.name,
      username: d.username,
      headline: d.headline,
      bio: d.bio,
      college: d.college,
      city: d.city,
      primaryRole,
      secondaryRoles,
      skills: normalizeTags(d.skills, 20),
      githubUsername: github,
      githubUrl: github ? `https://github.com/${github}` : null,
      portfolioUrl: normalizeUrl(d.portfolioUrl),
      linkedinUrl: normalizeUrl(d.linkedinUrl),
    },
  });

  revalidatePath("/settings/profile");
  revalidatePath(`/u/${me.username}`);
  revalidatePath(`/u/${d.username}`);
  return ok({ username: d.username });
}

const availabilitySchema = z.object({
  status: z.enum(asTuple(AVAILABILITY_OPTIONS)),
  commitmentMode: z.enum(asTuple(COMMITMENT_OPTIONS)).nullable(),
  locationPreference: z.enum(asTuple(LOCATION_OPTIONS)),
});

export async function updateAvailability(
  input: z.input<typeof availabilitySchema>,
): Promise<ActionResult<{ expiresAt: string | null }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);

  const parsed = availabilitySchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { status, commitmentMode, locationPreference } = parsed.data;
  if (status !== "BUSY" && !commitmentMode) return fail("Pick a commitment mode so teams know what you're up for.");

  const expiresAt = status === "BUSY" ? null : addDays(new Date(), AVAILABILITY_TTL_DAYS);
  await prisma.user.update({
    where: { id: gate.user.id },
    data: {
      availabilityStatus: status,
      commitmentMode,
      locationPreference,
      availabilityExpiresAt: expiresAt,
    },
  });

  revalidatePath("/settings/profile");
  revalidatePath(`/u/${gate.user.username}`);
  revalidatePath("/builders");
  return ok({ expiresAt: expiresAt?.toISOString() ?? null });
}

export async function refreshAvailability(): Promise<ActionResult<{ expiresAt: string }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  if (gate.user.availabilityStatus === "BUSY") return fail("You're marked Busy. Switch to Available or Open to Offers first.");

  const expiresAt = addDays(new Date(), AVAILABILITY_TTL_DAYS);
  await prisma.user.update({ where: { id: gate.user.id }, data: { availabilityExpiresAt: expiresAt } });
  revalidatePath("/settings/profile");
  revalidatePath(`/u/${gate.user.username}`);
  return ok({ expiresAt: expiresAt.toISOString() });
}

const projectSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, "Title is too short.").max(60),
  description: z.string().trim().min(4, "Add a one-line description.").max(140),
  techStack: z.array(z.string()).max(8).default([]),
  liveUrl: z.string().trim().max(200).optional(),
  repoUrl: z.string().trim().max(200).optional(),
  rolePlayed: z.string().trim().max(40).optional(),
});

export type ProjectInput = z.input<typeof projectSchema>;

export async function upsertProject(input: ProjectInput): Promise<ActionResult<{ id: string }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  const data = {
    title: d.title,
    description: d.description,
    techStack: normalizeTags(d.techStack, 8),
    liveUrl: normalizeUrl(d.liveUrl),
    repoUrl: normalizeUrl(d.repoUrl),
    rolePlayed: d.rolePlayed || null,
  };

  try {
    let id: string;
    if (d.id) {
      const existing = await prisma.project.findFirst({ where: { id: d.id, userId: gate.user.id }, select: { id: true } });
      if (!existing) return fail("Project not found.");
      await prisma.project.update({ where: { id: d.id }, data });
      id = d.id;
    } else {
      const count = await prisma.project.count({ where: { userId: gate.user.id } });
      if (count >= 24) return fail("You can showcase up to 24 projects.");
      const created = await prisma.project.create({ data: { ...data, userId: gate.user.id } });
      id = created.id;
    }
    await recalcShipScore(gate.user.id);
    revalidatePath("/settings/profile");
    revalidatePath(`/u/${gate.user.username}`);
    return ok({ id });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return fail("You've already added a project with this repo URL.");
    }
    throw err;
  }
}

export async function deleteProject(projectId: string): Promise<ActionResult> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const { count } = await prisma.project.deleteMany({ where: { id: projectId, userId: gate.user.id } });
  if (!count) return fail("Project not found.");
  await recalcShipScore(gate.user.id);
  revalidatePath("/settings/profile");
  revalidatePath(`/u/${gate.user.username}`);
  return ok();
}

export async function syncGithubRepos(): Promise<ActionResult<{ synced: number }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  try {
    const result = await syncTopRepos(gate.user.id);
    revalidatePath("/settings/profile");
    revalidatePath(`/u/${gate.user.username}`);
    return ok(result);
  } catch (err) {
    return fail(err instanceof Error ? err.message : "GitHub sync failed.");
  }
}
