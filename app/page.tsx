import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import {
  getActiveLobbies,
  getBoardCounts,
  getViewerContext,
  parseBoardFilters,
  parseBuilderFilters,
  type SearchParams,
} from "@/lib/queries";
import { formatDate } from "@/lib/time";
import { LOCATION_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { FilterBar } from "@/components/board/FilterBar";
import { BuildersDirectory, TeamsBoard } from "@/components/board/Boards";
import { Countdown } from "@/components/ui/Countdown";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const tab = sp.tab === "builders" ? "builders" : "slots";
  const user = await getCurrentUser();
  const [viewer, counts, lobbies] = await Promise.all([getViewerContext(user), getBoardCounts(), getActiveLobbies()]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* Compact editorial header — no hero */}
      <section className="grid grid-cols-1 gap-6 border-b border-line py-7 sm:py-9 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="meta mb-2">For hackathon squads, side projects and open-source</p>
          <h1 className="max-w-2xl text-[2rem] leading-[1.05] sm:text-[2.6rem]">
            Open slots on one side. Free builders on the other.
          </h1>
          <p className="mt-3 max-w-xl text-muted">
            Post the exact role your team is missing, or tell teams you&apos;re free this weekend. Availability expires in 14
            days, so everyone listed here is actually around.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/teams/new" className="btn-primary h-10 px-4">
            <Plus size={15} /> Post Open Slots
          </Link>
          <Link href="/settings/profile#availability" className="btn-secondary h-10 px-4">
            Set Availability
          </Link>
        </div>
      </section>

      {/* Live counters */}
      <dl className="grid grid-cols-3 border-b border-line font-mono">
        {[
          { label: "Open slots", value: counts.openSlots, accent: true },
          { label: "Builders free", value: counts.availableBuilders },
          { label: "Live lobbies", value: counts.liveLobbies },
        ].map((s, i) => (
          <div key={s.label} className={cn("py-3", i > 0 && "border-l border-line pl-3 sm:pl-5")}>
            <dt className="meta">{s.label}</dt>
            <dd className={cn("text-xl tabular-nums sm:text-2xl", s.accent && "text-signal")}>{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-8 py-6 lg:grid-cols-[1fr_15rem]">
        <section aria-label="Board">
          {/* Tab switch */}
          <div className="mb-3 flex items-end justify-between gap-3">
            <div role="tablist" className="grid w-full grid-cols-2 rounded border border-ink bg-surface p-0.5 sm:inline-flex sm:w-auto">
              <Link
                role="tab"
                aria-selected={tab === "slots"}
                href="/"
                scroll={false}
                className={cn(
                  "rounded-sm px-2 py-1.5 text-center font-mono text-xs uppercase leading-tight tracking-meta sm:px-3",
                  tab === "slots" ? "bg-ink text-white" : "text-ink hover:bg-canvas",
                )}
              >
                Open Team Slots
              </Link>
              <Link
                role="tab"
                aria-selected={tab === "builders"}
                href="/?tab=builders"
                scroll={false}
                className={cn(
                  "rounded-sm px-2 py-1.5 text-center font-mono text-xs uppercase leading-tight tracking-meta sm:px-3",
                  tab === "builders" ? "bg-ink text-white" : "text-ink hover:bg-canvas",
                )}
              >
                Available Builders
              </Link>
            </div>
            <Link
              href={tab === "slots" ? "/teams" : "/builders"}
              className="hidden items-center gap-1 text-sm text-muted hover:text-ink sm:inline-flex"
            >
              Full {tab === "slots" ? "board" : "directory"} <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mb-4">
            <Suspense fallback={<div className="card h-[104px]" />}>
              <FilterBar
                key={tab}
                kind={tab === "slots" ? "teams" : "builders"}
                lobbies={lobbies.map((l) => ({ slug: l.slug, name: l.name }))}
              />
            </Suspense>
          </div>

          {tab === "slots" ? (
            <TeamsBoard filters={parseBoardFilters(sp)} viewer={viewer} limit={24} columns={2} />
          ) : (
            <BuildersDirectory filters={parseBuilderFilters(sp)} viewer={viewer} limit={24} columns={2} />
          )}
        </section>

        {/* Rail: live lobbies */}
        <aside className="lg:border-l lg:border-line lg:pl-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base">Event lobbies</h2>
            <Link href="/lobbies" className="meta hover:text-ink">
              All
            </Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {lobbies.slice(0, 6).map((l) => (
              <li key={l.id}>
                <Link href={`/lobbies/${l.slug}`} className="group block py-3">
                  <p className="text-sm font-medium group-hover:underline">{l.name}</p>
                  <p className="meta mt-0.5 flex flex-wrap gap-x-2">
                    <span>{LOCATION_LABELS[l.mode]}</span>
                    {l.eventDate ? (
                      <>
                        <span>{formatDate(l.eventDate)}</span>
                        <Countdown target={l.eventDate} suffix="" className="text-[11px]" />
                      </>
                    ) : (
                      <span>Ongoing</span>
                    )}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          {lobbies.length === 0 ? <p className="text-sm text-muted">No live lobbies.</p> : null}
        </aside>
      </div>
    </div>
  );
}
