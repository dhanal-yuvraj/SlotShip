"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import type { VouchBadge } from "@/generated/prisma/client";
import { toggleVouch } from "@/lib/actions/vouch";
import { VOUCH_LABELS, VOUCH_OPTIONS } from "@/lib/constants";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";

type Teammate = { id: string; name: string | null; username: string; image: string | null; roleTitle: string };

/** 1-click peer vouches between teammates once the team is COMPLETED. */
export function VouchPanel({
  teamId,
  teammates,
  given,
}: {
  teamId: string;
  teammates: Teammate[];
  given: Array<{ toUserId: string; badgeType: VouchBadge }>;
}) {
  const [state, setState] = useState(() => new Set(given.map((g) => `${g.toUserId}:${g.badgeType}`)));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggle(toUserId: string, badge: VouchBadge) {
    const key = `${toUserId}:${badge}`;
    setError(null);
    // optimistic
    setState((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    startTransition(async () => {
      const res = await toggleVouch({ teamId, toUserId, badge });
      if (!res.ok) {
        setError(res.error);
        setState((prev) => {
          const next = new Set(prev);
          if (next.has(key)) next.delete(key);
          else next.add(key);
          return next;
        });
      }
    });
  }

  if (!teammates.length) return null;

  return (
    <section className="card p-4">
      <h2 className="section-title">Vouch for your teammates</h2>
      <p className="mb-4 text-sm text-muted">One click each. Vouches show on their public profile.</p>
      <ul className="divide-y divide-line">
        {teammates.map((t) => (
          <li key={t.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Avatar name={t.name} image={t.image} size={28} />
              <div>
                <p className="text-sm font-medium">{t.name ?? t.username}</p>
                <p className="meta">{t.roleTitle}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {VOUCH_OPTIONS.map((b) => {
                const on = state.has(`${t.id}:${b}`);
                return (
                  <button
                    key={b}
                    type="button"
                    disabled={isPending}
                    onClick={() => toggle(t.id, b)}
                    aria-pressed={on}
                    className={cn(
                      "pill cursor-pointer transition-colors",
                      on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink",
                    )}
                  >
                    {on ? <Check size={11} /> : null}
                    {VOUCH_LABELS[b]}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      {error ? <p className="mt-2 text-sm text-signal">{error}</p> : null}
    </section>
  );
}
