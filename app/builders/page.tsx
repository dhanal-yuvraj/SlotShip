import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { getViewerContext, parseBuilderFilters, type SearchParams } from "@/lib/queries";
import { FilterBar } from "@/components/board/FilterBar";
import { BuildersDirectory } from "@/components/board/Boards";

export const metadata: Metadata = { title: "Available Builders" };
export const dynamic = "force-dynamic";

export default async function BuildersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const viewer = await getViewerContext(user);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="meta">Directory</p>
          <h1 className="text-3xl">Available builders</h1>
          <p className="mt-1 text-sm text-muted">
            Only people whose availability hasn&apos;t expired. Leads can send a direct invite for a specific open slot.
          </p>
        </div>
        <Link href="/settings/profile#availability" className="btn-secondary">
          Set your availability
        </Link>
      </div>
      <div className="mb-4">
        <Suspense fallback={<div className="card h-[104px]" />}>
          <FilterBar kind="builders" />
        </Suspense>
      </div>
      <BuildersDirectory filters={parseBuilderFilters(sp)} viewer={viewer} limit={60} />
    </div>
  );
}
