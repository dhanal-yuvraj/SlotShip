import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { getActiveLobbies } from "@/lib/queries";
import { TeamForm } from "@/components/teams/TeamForm";

export const metadata: Metadata = { title: "Edit team" };

export default async function EditTeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/teams/${id}/edit`);
  const team = await prisma.team.findUnique({ where: { id } });
  if (!team) notFound();
  if (team.leaderId !== user.id) redirect(`/teams/${id}`);

  const lobbies = await getActiveLobbies();
  // Keep an archived lobby selectable if the team already uses it.
  const options = lobbies.map((l) => ({ id: l.id, name: l.name, eventDate: l.eventDate?.toISOString() ?? null }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <p className="meta">Edit listing</p>
      <h1 className="mb-8 text-3xl">{team.name}</h1>
      <TeamForm
        mode="edit"
        lobbies={options}
        initial={{
          id: team.id,
          type: team.type,
          name: team.name,
          description: team.description,
          lobbyId: options.some((o) => o.id === team.lobbyId) ? team.lobbyId : null,
          locationMode: team.locationMode,
          city: team.city ?? "",
          college: team.college ?? "",
          deadline: team.deadline?.toISOString() ?? null,
          techStack: team.techStack,
        }}
      />
      <p className="meta mt-6">Slots are managed from the team page.</p>
    </div>
  );
}
