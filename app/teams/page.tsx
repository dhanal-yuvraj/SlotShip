import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { getActiveLobbies, getViewerContext, parseBoardFilters, type SearchParams } from "@/lib/queries";
import { FilterBar } from "@/components/board/FilterBar";
import { TeamsBoard } from "@/components/board/Boards";

export const metadata: Metadata = { title: "Open Team Slots" };
export const dynamic = "force-dynamic";

export default async function TeamsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const [viewer, lobbies] = await Promise.all([getViewerContext(user), getActiveLobbies()]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="meta">Board</p>
          <h1 className="text-3xl">Open team slots</h1>
          <p className="mt-1 text-sm text-muted">Every card shows exactly which roles are filled and which are open.</p>
        </div>
        <Link href="/teams/new" className="btn-primary">
          <Plus size={15} /> Post Open Slots
        </Link>
      </div>
      <div className="mb-4">
        <Suspense fallback={<div className="card h-[104px]" />}>
          <FilterBar kind="teams" lobbies={lobbies.map((l) => ({ slug: l.slug, name: l.name }))} />
        </Suspense>
      </div>
      <TeamsBoard filters={parseBoardFilters(sp)} viewer={viewer} limit={60} />
    </div>
  );
}
