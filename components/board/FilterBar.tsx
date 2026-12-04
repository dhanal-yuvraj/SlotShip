"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, X } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import {
  COMMITMENT_LABELS,
  COMMITMENT_OPTIONS,
  LOCATION_LABELS,
  LOCATION_OPTIONS,
  ROLE_LABELS,
  ROLE_OPTIONS,
  TEAM_LOCATION_LABELS,
  TEAM_LOCATION_OPTIONS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

type Props = {
  kind: "teams" | "builders";
  lobbies?: Array<{ slug: string; name: string }>;
  /** Params the bar must keep (e.g. the homepage `tab`). */
  preserve?: string[];
};

const TEAM_KEYS = ["role", "type", "location", "lobby", "stack", "q"];
const BUILDER_KEYS = ["role", "commitment", "location", "city", "now", "stack", "q"];

export function FilterBar({ kind, lobbies = [], preserve = ["tab"] }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [stack, setStack] = useState(searchParams.get("stack") ?? "");
  const [city, setCity] = useState(searchParams.get("city") ?? "");
  const [q, setQ] = useState(searchParams.get("q") ?? "");

  const keys = kind === "teams" ? TEAM_KEYS : BUILDER_KEYS;
  const activeCount = keys.filter((k) => searchParams.get(k)).length;

  function apply(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    for (const [k, v] of Object.entries(updates)) {
      trackEvent("directory_filtered", { directory: kind, filter: k, value: v || "(cleared)" });
    }
  }

  // Debounce free-text fields so we don't navigate on every keystroke.
  const latest = useRef({ stack, city, q });
  useEffect(() => {
    latest.current = { stack, city, q };
    const t = setTimeout(() => {
      const updates: Record<string, string | null> = {};
      for (const key of ["stack", "city", "q"] as const) {
        const val = latest.current[key].trim();
        if ((searchParams.get(key) ?? "") !== val) updates[key] = val || null;
      }
      if (Object.keys(updates).length) apply(updates);
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stack, city, q]);

  function clearAll() {
    const params = new URLSearchParams();
    for (const p of preserve) {
      const v = searchParams.get(p);
      if (v) params.set(p, v);
    }
    setStack("");
    setCity("");
    setQ("");
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    trackEvent("directory_filtered", { directory: kind, filter: "all", value: "(cleared)" });
  }

  const select = "input h-9 py-0 pr-8 text-[13px]";

  return (
    <div className="card flex flex-col gap-2 p-2.5 sm:p-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-6">
        <select
          aria-label="Role"
          className={select}
          value={searchParams.get("role") ?? ""}
          onChange={(e) => apply({ role: e.target.value || null })}
        >
          <option value="">{kind === "teams" ? "Any open role" : "Any role"}</option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>

        {kind === "teams" ? (
          <>
            <select
              aria-label="Listing type"
              className={select}
              value={searchParams.get("type") ?? ""}
              onChange={(e) => apply({ type: e.target.value || null })}
            >
              <option value="">Hackathons + projects</option>
              <option value="HACKATHON">Hackathon teams</option>
              <option value="SIDE_PROJECT">Websites / side projects</option>
            </select>
            <select
              aria-label="Location"
              className={select}
              value={searchParams.get("location") ?? ""}
              onChange={(e) => apply({ location: e.target.value || null })}
            >
              <option value="">Anywhere</option>
              {TEAM_LOCATION_OPTIONS.map((l) => (
                <option key={l} value={l}>
                  {TEAM_LOCATION_LABELS[l]}
                </option>
              ))}
            </select>
            <select
              aria-label="Event lobby"
              className={select}
              value={searchParams.get("lobby") ?? ""}
              onChange={(e) => apply({ lobby: e.target.value || null })}
            >
              <option value="">All lobbies</option>
              {lobbies.map((l) => (
                <option key={l.slug} value={l.slug}>
                  {l.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <select
              aria-label="Commitment"
              className={select}
              value={searchParams.get("commitment") ?? ""}
              onChange={(e) => apply({ commitment: e.target.value || null })}
            >
              <option value="">Any commitment</option>
              {COMMITMENT_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {COMMITMENT_LABELS[c]}
                </option>
              ))}
            </select>
            <select
              aria-label="Location preference"
              className={select}
              value={searchParams.get("location") ?? ""}
              onChange={(e) => apply({ location: e.target.value || null })}
            >
              <option value="">Online or in person</option>
              {LOCATION_OPTIONS.map((l) => (
                <option key={l} value={l}>
                  {LOCATION_LABELS[l]}
                </option>
              ))}
            </select>
            <input
              aria-label="City or college"
              className="input h-9 text-[13px]"
              placeholder="City or college"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </>
        )}

        <input
          aria-label="Tech stack"
          className="input h-9 font-mono text-[12px]"
          placeholder="Stack: react, python…"
          value={stack}
          onChange={(e) => setStack(e.target.value)}
        />
        <input
          aria-label="Search"
          className="input h-9 text-[13px]"
          placeholder={kind === "teams" ? "Search teams" : "Search names"}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        {kind === "builders" ? (
          <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-signal"
              checked={searchParams.get("now") === "1"}
              onChange={(e) => apply({ now: e.target.checked ? "1" : null })}
            />
            <span className="font-mono text-xs uppercase tracking-meta">Available now only</span>
          </label>
        ) : (
          <span className="meta">Tap an open slot to apply</span>
        )}
        <div className="flex items-center gap-2">
          {isPending ? <Loader2 size={14} className="animate-spin text-muted" aria-label="Loading" /> : null}
          <button
            type="button"
            onClick={clearAll}
            disabled={activeCount === 0}
            className={cn("btn-ghost btn-sm", activeCount === 0 && "invisible")}
          >
            <X size={12} /> Clear {activeCount}
          </button>
        </div>
      </div>
    </div>
  );
}
