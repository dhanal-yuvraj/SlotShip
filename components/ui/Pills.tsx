import type { AvailabilityStatus, MatchStatus, SlotStatus, TeamStatus, UserStatus } from "@/generated/prisma/client";
import { BadgeCheck } from "lucide-react";
import { AVAILABILITY_LABELS, MATCH_STATUS_LABELS, TEAM_STATUS_LABELS, USER_STATUS_LABELS } from "@/lib/constants";
import { effectiveAvailability } from "@/lib/availability";
import { cn } from "@/lib/utils";

export function AvailabilityPill({
  status,
  expiresAt,
  className,
}: {
  status: AvailabilityStatus;
  expiresAt: Date | string | null;
  className?: string;
}) {
  const eff = effectiveAvailability(status, expiresAt);
  const styles: Record<typeof eff, string> = {
    AVAILABLE_NOW: "border-go/30 bg-go-tint text-go",
    OPEN_TO_OFFERS: "border-ink/20 bg-surface text-ink",
    BUSY: "border-line bg-canvas text-muted",
    EXPIRED: "border-warn/30 bg-warn-tint text-warn",
  };
  return (
    <span className={cn("pill", styles[eff], className)}>
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          eff === "AVAILABLE_NOW" ? "bg-go" : eff === "EXPIRED" ? "bg-warn" : eff === "BUSY" ? "bg-muted" : "bg-ink",
        )}
      />
      {eff === "EXPIRED" ? "Availability expired" : AVAILABILITY_LABELS[eff]}
    </span>
  );
}

export function SlotStatusPill({ status }: { status: SlotStatus }) {
  return status === "OPEN" ? (
    <span className="pill border-signal bg-signal text-white">Open</span>
  ) : (
    <span className="pill border-go/30 bg-go-tint text-go">Filled</span>
  );
}

export function TeamStatusPill({ status }: { status: TeamStatus }) {
  const styles: Record<TeamStatus, string> = {
    RECRUITING: "border-signal text-signal bg-surface",
    FULL: "border-go/30 bg-go-tint text-go",
    COMPLETED: "border-ink bg-ink text-white",
    ARCHIVED: "border-line bg-canvas text-muted",
  };
  return <span className={cn("pill", styles[status])}>{TEAM_STATUS_LABELS[status]}</span>;
}

export function MatchStatusPill({ status }: { status: MatchStatus }) {
  const styles: Record<MatchStatus, string> = {
    PENDING: "border-ink/30 bg-surface text-ink",
    ACCEPTED: "border-go/30 bg-go-tint text-go",
    DECLINED: "border-line bg-canvas text-muted",
    EXPIRED: "border-warn/30 bg-warn-tint text-warn",
  };
  return <span className={cn("pill", styles[status])}>{MATCH_STATUS_LABELS[status]}</span>;
}

export function UserStatusPill({ status }: { status: UserStatus }) {
  const styles: Record<UserStatus, string> = {
    ACTIVE: "border-go/30 bg-go-tint text-go",
    SUSPENDED: "border-warn/30 bg-warn-tint text-warn",
    BANNED: "border-signal bg-signal-tint text-signal",
  };
  return <span className={cn("pill", styles[status])}>{USER_STATUS_LABELS[status]}</span>;
}

export function VerifiedMark({ size = 14 }: { size?: number }) {
  return (
    <span title="Verified builder" className="inline-flex text-ink">
      <BadgeCheck size={size} strokeWidth={2.25} aria-label="Verified" />
    </span>
  );
}
