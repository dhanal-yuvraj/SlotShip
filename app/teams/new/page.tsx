import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { getActiveLobbies, type SearchParams } from "@/lib/queries";
import { TeamForm } from "@/components/teams/TeamForm";

export const metadata: Metadata = { title: "Post Open Slots" };

export default async function NewTeamPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireUser("/teams/new");
  const sp = await searchParams;
  const lobbies = await getActiveLobbies();
  const preselect = typeof sp.lobby === "string" ? lobbies.find((l) => l.slug === sp.lobby) : undefined;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <p className="meta">New listing</p>
      <h1 className="text-3xl">Post open slots</h1>
      <p className="mb-8 mt-1 text-muted">
        List every role on the team — the filled ones too. Builders trust a card that shows the whole squad.
      </p>
      {user.status !== "ACTIVE" ? (
        <p className="rounded border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-warn">
          Your account is suspended, so you can&apos;t post new teams right now.
        </p>
      ) : (
        <TeamForm
          mode="create"
          myRole={user.primaryRole}
          lobbies={lobbies.map((l) => ({ id: l.id, name: l.name, eventDate: l.eventDate?.toISOString() ?? null }))}
          initial={{
            type: "HACKATHON",
            name: "",
            description: "",
            lobbyId: preselect?.id ?? null,
            locationMode: "ONLINE",
            city: user.city ?? "",
            college: user.college ?? "",
            deadline: preselect?.eventDate?.toISOString() ?? null,
            techStack: [],
          }}
        />
      )}
    </div>
  );
}
