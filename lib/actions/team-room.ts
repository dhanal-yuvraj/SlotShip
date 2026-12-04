"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { gateActiveUser } from "@/lib/session";
import { fail, ok, zodMessage, type ActionResult } from "@/lib/action-result";
import { getTeamMembership } from "@/lib/team-helpers";

const taskSchema = z.object({ teamId: z.string().min(1), title: z.string().trim().min(2).max(120) });

export async function addTask(input: z.input<typeof taskSchema>): Promise<ActionResult> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  if (!(await getTeamMembership(parsed.data.teamId, gate.user.id))) return fail("Only teammates can edit the checklist.");

  const count = await prisma.teamTask.count({ where: { teamId: parsed.data.teamId } });
  if (count >= 50) return fail("Checklist is full (50 items).");
  await prisma.teamTask.create({ data: { ...parsed.data, createdById: gate.user.id } });
  revalidatePath(`/teams/${parsed.data.teamId}/chat`);
  return ok();
}

async function memberTask(taskId: string, userId: string) {
  const task = await prisma.teamTask.findUnique({ where: { id: taskId }, select: { id: true, teamId: true, isDone: true } });
  if (!task) return null;
  return (await getTeamMembership(task.teamId, userId)) ? task : null;
}

export async function toggleTask(taskId: string): Promise<ActionResult<{ isDone: boolean }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const task = await memberTask(taskId, gate.user.id);
  if (!task) return fail("Task not found.");
  const updated = await prisma.teamTask.update({ where: { id: taskId }, data: { isDone: !task.isDone } });
  revalidatePath(`/teams/${task.teamId}/chat`);
  return ok({ isDone: updated.isDone });
}

export async function deleteTask(taskId: string): Promise<ActionResult> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);
  const task = await memberTask(taskId, gate.user.id);
  if (!task) return fail("Task not found.");
  await prisma.teamTask.delete({ where: { id: taskId } });
  revalidatePath(`/teams/${task.teamId}/chat`);
  return ok();
}
