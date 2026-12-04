"use client";

import { Check, Clock, LockOpen } from "lucide-react";
import { useApply, type ApplyTarget } from "./ApplyProvider";
import { cn } from "@/lib/utils";

type SlotChipProps = {
  slot: {
    id: string;
    role: string;
    roleTitle: string;
    status: "OPEN" | "FILLED";
    requiredSkills: string[];
    filledBy?: { name: string | null; username: string } | null;
  };
  team: { id: string; name: string; leaderId: string; status: string };
  size?: "sm" | "md";
};

/**
 * `[React / Next.js · OPEN]` — open chips are buttons that open the shared apply dialog.
 * Filled chips are static. Viewers already on the team can't apply to their own slots.
 */
export function SlotChip({ slot, team, size = "sm" }: SlotChipProps) {
  const ctx = useApply();
  const base = cn(
    "inline-flex max-w-full items-center gap-1.5 rounded-sm border font-mono uppercase tracking-meta",
    size === "sm" ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs",
  );

  if (slot.status === "FILLED") {
    return (
      <span
        className={cn(base, "border-go/25 bg-go-tint text-go")}
        title={slot.filledBy ? `Filled by ${slot.filledBy.name ?? slot.filledBy.username}` : "Filled"}
      >
        <span className="truncate">{slot.roleTitle}</span>
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-0.5">
          Filled <Check size={12} strokeWidth={2.5} />
        </span>
      </span>
    );
  }

  const viewer = ctx?.viewer;
  const onTeam = viewer?.userId && (viewer.userId === team.leaderId || viewer.memberTeamIds.includes(team.id));
  const applied = ctx?.pendingSlotIds.has(slot.id);
  const recruiting = team.status === "RECRUITING";

  if (applied) {
    return (
      <span className={cn(base, "border-ink/40 bg-surface text-ink")}>
        <span className="truncate">{slot.roleTitle}</span>
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-0.5">
          Applied <Clock size={12} />
        </span>
      </span>
    );
  }

  const label = (
    <>
      <span className="truncate">{slot.roleTitle}</span>
      <span aria-hidden>·</span>
      <span className="inline-flex items-center gap-0.5">
        Open <LockOpen size={12} strokeWidth={2.5} />
      </span>
    </>
  );

  if (!ctx || onTeam || !recruiting) {
    return (
      <span className={cn(base, "border-signal bg-surface text-signal")} title={onTeam ? "Your team" : undefined}>
        {label}
      </span>
    );
  }

  const target: ApplyTarget = {
    slotId: slot.id,
    roleTitle: slot.roleTitle,
    role: slot.role,
    requiredSkills: slot.requiredSkills,
    teamId: team.id,
    teamName: team.name,
    leaderId: team.leaderId,
  };

  return (
    <button
      type="button"
      onClick={() => ctx.openApply(target)}
      className={cn(
        base,
        "border-signal bg-signal text-white transition-[box-shadow,transform] hover:shadow-hard active:translate-x-px active:translate-y-px active:shadow-none",
      )}
      aria-label={`Apply to the ${slot.roleTitle} slot on ${team.name}`}
    >
      {label}
    </button>
  );
}
