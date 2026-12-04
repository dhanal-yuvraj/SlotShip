import type { ReactNode } from "react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-4xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1fr_22rem]">
      <div className="hidden md:block">
        <p className="meta">How it works</p>
        <ol className="mt-4 space-y-5">
          {[
            ["01", "Teams post slots", "Every role on the squad, filled and open, with a deadline and location."],
            ["02", "Builders set availability", "Weekend hackathon, 5-10 hrs a week, or OSS. Expires in 14 days."],
            ["03", "Apply or invite", "Pin a project as proof, or send a direct slot invite that expires in 24h."],
            ["04", "Accept, build, vouch", "The slot fills, the team room opens, and teammates vouch once you ship."],
          ].map(([n, t, b]) => (
            <li key={n} className="grid grid-cols-[2.5rem_1fr] border-t border-line pt-4">
              <span className="font-mono text-sm text-signal">{n}</span>
              <div>
                <p className="font-display font-bold tracking-display">{t}</p>
                <p className="text-sm text-muted">{b}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="card p-6">
        <h1 className="text-2xl">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-muted">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
