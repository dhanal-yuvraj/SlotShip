"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyPoint } from "@/lib/admin-metrics";

// Series colours validated for CVD separation against the white card surface.
const SIGNUPS = "#E84A27";
const TEAMS = "#E84A27";
const FILLED = "#2B6CB0";
const GRID = "#E2E0D8";
const AXIS = "#63625C";
const INK = "#141413";

const axisTick = { fill: AXIS, fontSize: 11, fontFamily: "var(--font-mono)" };
const tooltipStyle = {
  contentStyle: {
    background: "#FFFFFF",
    border: `1px solid ${INK}`,
    borderRadius: 4,
    boxShadow: `2px 2px 0 0 ${INK}`,
    fontFamily: "var(--font-mono)",
    fontSize: 12,
    color: INK,
  },
  labelStyle: { color: INK, fontWeight: 600, marginBottom: 2 },
  itemStyle: { color: INK, padding: 0 },
  cursor: { fill: "rgba(20,20,19,0.05)", stroke: INK, strokeWidth: 1 },
};

function ChartCard({
  title,
  total,
  children,
  table,
}: {
  title: string;
  total: string;
  children: React.ReactNode;
  table: React.ReactNode;
}) {
  return (
    <section className="card p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-bold tracking-display">{title}</h2>
        <span className="font-mono text-xs text-muted">{total}</span>
      </div>
      <div className="h-56 w-full">{children}</div>
      <details className="mt-2">
        <summary className="meta cursor-pointer hover:text-ink">Table view</summary>
        <div className="mt-2 max-h-48 overflow-y-auto">{table}</div>
      </details>
    </section>
  );
}

export function GrowthCharts({ data }: { data: DailyPoint[] }) {
  const sum = (k: "signups" | "teams" | "filled") => data.reduce((n, d) => n + d[k], 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ChartCard
        title="Daily new signups"
        total={`${sum("signups")} in 14d`}
        table={
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 font-normal">Day</th>
                <th className="py-1 text-right font-normal">Signups</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.day} className="border-t border-line">
                  <td className="py-1">{d.label}</td>
                  <td className="py-1 text-right tabular-nums">{d.signups}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={16} />
            <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="signups" name="Signups" fill={SIGNUPS} radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Teams created vs. slots filled"
        total={`${sum("teams")} teams · ${sum("filled")} fills`}
        table={
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 font-normal">Day</th>
                <th className="py-1 text-right font-normal">Teams</th>
                <th className="py-1 text-right font-normal">Filled</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.day} className="border-t border-line">
                  <td className="py-1">{d.label}</td>
                  <td className="py-1 text-right tabular-nums">{d.teams}</td>
                  <td className="py-1 text-right tabular-nums">{d.filled}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={16} />
            <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
            <Tooltip {...tooltipStyle} cursor={{ stroke: INK, strokeWidth: 1, strokeDasharray: "3 3" }} />
            <Legend
              verticalAlign="top"
              align="right"
              iconType="plainline"
              height={24}
              wrapperStyle={{ fontFamily: "var(--font-mono)", fontSize: 11, color: INK }}
            />
            <Line
              type="monotone"
              dataKey="teams"
              name="Teams created"
              stroke={TEAMS}
              strokeWidth={2}
              dot={{ r: 3, fill: TEAMS, stroke: "#FFFFFF", strokeWidth: 2 }}
              activeDot={{ r: 5, stroke: "#FFFFFF", strokeWidth: 2 }}
            />
            <Line
              type="monotone"
              dataKey="filled"
              name="Slots filled"
              stroke={FILLED}
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={{ r: 3, fill: FILLED, stroke: "#FFFFFF", strokeWidth: 2 }}
              activeDot={{ r: 5, stroke: "#FFFFFF", strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
