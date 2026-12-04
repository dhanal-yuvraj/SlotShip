"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import type { AvailabilityStatus, CommitmentMode, LocationMode } from "@/generated/prisma/client";
import { refreshAvailability, updateAvailability } from "@/lib/actions/profile";
import { trackEvent } from "@/lib/analytics";
import {
  AVAILABILITY_LABELS,
  AVAILABILITY_OPTIONS,
  AVAILABILITY_TTL_DAYS,
  COMMITMENT_LABELS,
  COMMITMENT_OPTIONS,
  LOCATION_LABELS,
  LOCATION_OPTIONS,
} from "@/lib/constants";
import { effectiveAvailability } from "@/lib/availability";
import { cn } from "@/lib/utils";
import { Countdown } from "@/components/ui/Countdown";
import { FormError, FormSuccess } from "@/components/ui/EmptyState";

export function AvailabilityForm({
  initial,
}: {
  initial: {
    status: AvailabilityStatus;
    commitmentMode: CommitmentMode | null;
    locationPreference: LocationMode;
    expiresAt: string | null;
    city: string | null;
  };
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initial.status);
  const [commitment, setCommitment] = useState<CommitmentMode | null>(initial.commitmentMode);
  const [location, setLocation] = useState(initial.locationPreference);
  const [expiresAt, setExpiresAt] = useState(initial.expiresAt);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const effective = effectiveAvailability(initial.status, expiresAt);

  function save() {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await updateAvailability({ status, commitmentMode: commitment, locationPreference: location });
      if (!res.ok) return setError(res.error);
      setExpiresAt(res.data.expiresAt);
      trackEvent("availability_updated", { status, commitment_mode: commitment, location, action: "save" });
      setSuccess(
        status === "BUSY"
          ? "You're hidden from the directory."
          : `You're listed in the directory for the next ${AVAILABILITY_TTL_DAYS} days.`,
      );
      router.refresh();
    });
  }

  function refresh() {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await refreshAvailability();
      if (!res.ok) return setError(res.error);
      setExpiresAt(res.data.expiresAt);
      trackEvent("availability_updated", { status: initial.status, action: "refresh" });
      setSuccess(`Refreshed. Visible for another ${AVAILABILITY_TTL_DAYS} days.`);
      router.refresh();
    });
  }

  const statusStyles: Record<AvailabilityStatus, string> = {
    AVAILABLE_NOW: "bg-go text-white border-go",
    OPEN_TO_OFFERS: "bg-ink text-white border-ink",
    BUSY: "bg-muted text-white border-muted",
  };

  return (
    <div className="space-y-6">
      {/* Expiry strip */}
      {initial.status !== "BUSY" ? (
        <div
          className={cn(
            "flex flex-col gap-2 rounded border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between",
            effective === "EXPIRED" ? "border-warn/40 bg-warn-tint" : "border-line bg-canvas",
          )}
        >
          <p className="font-mono text-xs">
            {effective === "EXPIRED" ? (
              <span className="text-warn">EXPIRED — you&apos;re hidden from the directory until you refresh.</span>
            ) : expiresAt ? (
              <>
                VISIBLE FOR <Countdown target={expiresAt} suffix="" className="text-xs" /> · AUTO-EXPIRES SO THE
                DIRECTORY HAS NO GHOSTS
              </>
            ) : null}
          </p>
          <button type="button" className="btn-secondary btn-sm" onClick={refresh} disabled={isPending}>
            <RefreshCw size={12} /> Refresh Availability
          </button>
        </div>
      ) : null}

      <fieldset>
        <legend className="label">Status</legend>
        <div className="grid grid-cols-3 gap-1 rounded border border-line bg-surface p-1">
          {AVAILABILITY_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
              className={cn(
                "rounded-sm border px-2 py-2 font-mono text-[11px] uppercase tracking-meta transition-colors sm:text-xs",
                status === s ? statusStyles[s] : "border-transparent text-ink hover:bg-canvas",
              )}
            >
              {AVAILABILITY_LABELS[s]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={status === "BUSY"} className={cn(status === "BUSY" && "opacity-50")}>
        <legend className="label">Commitment mode</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {COMMITMENT_OPTIONS.map((c) => (
            <label
              key={c}
              className={cn(
                "cursor-pointer rounded border bg-surface p-3 text-sm",
                commitment === c ? "border-ink shadow-hard" : "border-line hover:border-ink/40",
              )}
            >
              <input type="radio" name="commitment" className="sr-only" checked={commitment === c} onChange={() => setCommitment(c)} />
              {COMMITMENT_LABELS[c]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={status === "BUSY"} className={cn(status === "BUSY" && "opacity-50")}>
        <legend className="label">Location preference</legend>
        <div className="flex flex-wrap gap-2">
          {LOCATION_OPTIONS.map((l) => (
            <label
              key={l}
              className={cn(
                "cursor-pointer rounded border px-3 py-1.5 font-mono text-xs uppercase tracking-meta",
                location === l ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink/40",
              )}
            >
              <input type="radio" name="location" className="sr-only" checked={location === l} onChange={() => setLocation(l)} />
              {LOCATION_LABELS[l]}
              {l === "IN_PERSON" && initial.city ? ` · ${initial.city}` : ""}
            </label>
          ))}
        </div>
        {location !== "ONLINE" && !initial.city ? (
          <p className="mt-2 text-xs text-warn">Add your city in the profile section so in-person teams can find you.</p>
        ) : null}
      </fieldset>

      <FormError message={error} />
      <FormSuccess message={success} />
      <div className="flex justify-end">
        <button type="button" className="btn-primary" onClick={save} disabled={isPending}>
          {isPending ? "Saving…" : "Save availability"}
        </button>
      </div>
    </div>
  );
}
