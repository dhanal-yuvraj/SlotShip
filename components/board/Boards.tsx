import { getBoardTeams, getBuilders, type BoardFilters, type BuilderFilters } from "@/lib/queries";
import type { ViewerContext } from "@/lib/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { ApplyProvider } from "@/components/teams/ApplyProvider";
import { TeamCard } from "@/components/teams/TeamCard";
import { InviteProvider } from "@/components/builders/InviteProvider";
import { BuilderCard } from "@/components/builders/BuilderCard";

export async function TeamsBoard({
  filters,
  viewer,
  limit = 30,
  lobbyId,
  columns = 3,
}: {
  filters: BoardFilters;
  viewer: ViewerContext;
  limit?: number;
  lobbyId?: string;
  columns?: 2 | 3;
}) {
  const teams = await getBoardTeams(filters, { limit, lobbyId });
  const filtered = Object.values(filters).some(Boolean);

  if (!teams.length) {
    return (
      <EmptyState
        title={filtered ? "No open slots match these filters" : "No teams recruiting yet"}
        body={
          filtered
            ? "Widen the filters, or post your own team and let builders come to you."
            : "Be the first: post your team's open slots and share the card in your group chat."
        }
        action={{ href: "/teams/new", label: "Post open slots" }}
      />
    );
  }

  return (
    <ApplyProvider viewer={viewer}>
      <div className={columns === 3 ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" : "grid grid-cols-1 gap-3 sm:grid-cols-2"}>
        {teams.map((team) => (
          <TeamCard key={team.id} team={team} />
        ))}
      </div>
    </ApplyProvider>
  );
}

export async function BuildersDirectory({
  filters,
  viewer,
  limit = 30,
  lobbyId,
  columns = 3,
}: {
  filters: BuilderFilters;
  viewer: ViewerContext;
  limit?: number;
  lobbyId?: string;
  columns?: 2 | 3;
}) {
  const builders = await getBuilders(filters, { limit, lobbyId });
  const filtered = Object.values(filters).some(Boolean);

  if (!builders.length) {
    return (
      <EmptyState
        title={filtered ? "No available builders match" : "Nobody has set availability yet"}
        body="Availability expires after 14 days, so this list only shows people who are actually free."
        action={{ href: "/settings/profile#availability", label: "Set your availability" }}
      />
    );
  }

  return (
    <InviteProvider viewer={viewer}>
      <div className={columns === 3 ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" : "grid grid-cols-1 gap-3 sm:grid-cols-2"}>
        {builders.map((b) => (
          <BuilderCard key={b.id} builder={b} />
        ))}
      </div>
    </InviteProvider>
  );
}
