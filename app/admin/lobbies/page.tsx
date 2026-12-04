import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { availableBuilderWhere } from "@/lib/availability";
import { LobbiesManager } from "@/components/admin/LobbiesManager";

export const metadata: Metadata = { title: "Event lobbies" };

export default async function AdminLobbiesPage() {
  await requireAdmin();
  const lobbies = await prisma.eventLobby.findMany({
    orderBy: [{ isArchived: "asc" }, { isFeatured: "desc" }, { eventDate: { sort: "asc", nulls: "last" } }],
    include: {
      _count: {
        select: {
          teams: { where: { status: { in: ["RECRUITING", "FULL"] } } },
          builders: { where: availableBuilderWhere() },
        },
      },
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="meta">Operations</p>
        <h1 className="text-3xl">Event lobbies</h1>
        <p className="mt-1 text-sm text-muted">Create hubs for upcoming hackathons and build sprints. Archived lobbies disappear from the site.</p>
      </div>
      <LobbiesManager
        lobbies={lobbies.map((l) => ({
          id: l.id,
          name: l.name,
          slug: l.slug,
          description: l.description,
          eventDate: l.eventDate?.toISOString() ?? null,
          mode: l.mode,
          location: l.location,
          websiteUrl: l.websiteUrl,
          isFeatured: l.isFeatured,
          isArchived: l.isArchived,
          teamCount: l._count.teams,
          builderCount: l._count.builders,
        }))}
      />
    </div>
  );
}
