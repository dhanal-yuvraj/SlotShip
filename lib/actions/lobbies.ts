"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { gateActiveUser } from "@/lib/session";
import { fail, ok, type ActionResult } from "@/lib/action-result";

/** Solo builders join a lobby so teams in that event can find them. */
export async function toggleLobbyMembership(lobbyId: string): Promise<ActionResult<{ joined: boolean }>> {
  const gate = await gateActiveUser();
  if (gate.error !== undefined) return fail(gate.error);

  const lobby = await prisma.eventLobby.findFirst({
    where: { id: lobbyId, isArchived: false },
    select: { slug: true, builders: { where: { id: gate.user.id }, select: { id: true } } },
  });
  if (!lobby) return fail("Lobby not found.");

  const joined = lobby.builders.length > 0;
  await prisma.eventLobby.update({
    where: { id: lobbyId },
    data: { builders: joined ? { disconnect: { id: gate.user.id } } : { connect: { id: gate.user.id } } },
  });
  revalidatePath(`/lobbies/${lobby.slug}`);
  revalidatePath("/lobbies");
  return ok({ joined: !joined });
}
