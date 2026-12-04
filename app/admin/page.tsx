import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import { ExternalLink } from "lucide-react";
import { getDailySeries, getKpis, getRecentActivity } from "@/lib/admin-metrics";
import { getAnalyticsTools } from "@/lib/analytics-config";
import { relativeTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { GrowthCharts } from "@/components/admin/GrowthCharts";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [kpis, series, activity] = await Promise.all([getKpis(), getDailySeries(14), getRecentActivity(14)]);
  const tools = getAnalyticsTools();

  const strip = [
    { label: "Total users", value: kpis.totalUsers.toLocaleString("en-IN") },
    { label: "Active available builders", value: kpis.activeAvailable.toLocaleString("en-IN") },
    { label: "Total teams", value: kpis.totalTeams.toLocaleString("en-IN") },
    {
      label: "Slot fill rate",
      value: `${kpis.fillRate}%`,
      sub: `${kpis.filledSlots} filled · ${kpis.openSlots} open`,
      accent: true,
    },
    { label: "Pending match requests", value: kpis.pendingRequests.toLocaleString("en-IN") },
    { label: "Total peer vouches", value: kpis.totalVouches.toLocaleString("en-IN") },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="meta">Business overview</p>
        <h1 className="text-3xl">Analytics hub</h1>
      </div>

      {/* KPI strip — queried live from Postgres */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3 xl:grid-cols-6"
      >
        {strip.map((k) => (
          <div key={k.label} className="bg-surface p-4">
            <p className="meta leading-tight">{k.label}</p>
            <p className={cn("mt-1 font-mono text-2xl tabular-nums", k.accent && "text-signal")}>{k.value}</p>
            {k.sub ? <p className="font-mono text-[11px] text-muted">{k.sub}</p> : null}
          </div>
        ))}
      </section>

      <GrowthCharts data={series} />

      {/* External analytics status & quick-launch */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="section-title">Website & product analytics</h2>
          <span className="meta">Page views & sessions live in these tools, not Postgres</span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {tools.map((t) => (
            <div key={t.key} className="card flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display font-bold tracking-display">{t.name}</p>
                <span
                  className={cn(
                    "pill shrink-0",
                    t.connected ? "border-go/30 bg-go-tint text-go" : "border-warn/30 bg-warn-tint text-warn",
                  )}
                >
                  {t.connected ? "Connected" : "Not configured"}
                </span>
              </div>
              <p className="truncate font-mono text-[12px] text-muted" title={t.detail}>
                {t.detail}
              </p>
              <a
                href={t.dashboardUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary btn-sm mt-auto self-start"
              >
                Open dashboard <ExternalLink size={12} />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Activity feed */}
      <section>
        <h2 className="section-title mb-3">Recent platform activity</h2>
        <ol className="card divide-y divide-line">
          {activity.map((a) => (
            <li key={a.id} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 px-4 py-2.5">
              <span
                className={cn(
                  "pill justify-center",
                  a.kind === "signup" && "border-line text-ink",
                  a.kind === "team" && "border-signal text-signal",
                  a.kind === "filled" && "border-go/30 bg-go-tint text-go",
                )}
              >
                {a.kind === "signup" ? "Signup" : a.kind === "team" ? "New team" : "Filled"}
              </span>
              <Link href={a.href} className="truncate text-sm hover:underline">
                {a.title}
                {a.meta ? <span className="text-muted"> · {a.meta}</span> : null}
              </Link>
              <span className="font-mono text-[11px] text-muted">{relativeTime(a.at)}</span>
            </li>
          ))}
          {activity.length === 0 ? <li className="px-4 py-6 text-center text-sm text-muted">No activity yet.</li> : null}
        </ol>
      </section>
    </div>
  );
}
