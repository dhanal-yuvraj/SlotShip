import type {
  AvailabilityStatus,
  BuilderRole,
  CommitmentMode,
  LocationMode,
  MatchStatus,
  TeamLocation,
  TeamStatus,
  TeamType,
  UserStatus,
  VouchBadge,
} from "@/generated/prisma/client";

// Type-only imports above, so this module is safe in client components.

export const APP_NAME = "SlotShip";
export const APP_TIMEZONE = "Asia/Kolkata";

export const AVAILABILITY_TTL_DAYS = 14;
export const INVITE_TTL_HOURS = 24;
export const PITCH_MAX = 280;
export const MAX_SLOTS = 8;

export const ROLE_LABELS: Record<BuilderRole, string> = {
  FRONTEND: "Frontend",
  BACKEND: "Backend",
  FULL_STACK: "Full-Stack",
  UI_UX: "UI/UX",
  AI_ML: "AI/ML",
  MOBILE: "Mobile",
  PITCH_PRODUCT: "Pitch/Product",
};
export const ROLE_OPTIONS = Object.keys(ROLE_LABELS) as BuilderRole[];

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  AVAILABLE_NOW: "Available Now",
  OPEN_TO_OFFERS: "Open to Offers",
  BUSY: "Busy",
};
export const AVAILABILITY_OPTIONS = Object.keys(AVAILABILITY_LABELS) as AvailabilityStatus[];

export const COMMITMENT_LABELS: Record<CommitmentMode, string> = {
  WEEKEND_HACKATHON: "48h Weekend Hackathon",
  SIDE_PROJECT: "Side Project (5-10 hrs/wk)",
  OPEN_SOURCE: "Open-Source / Website Contributor",
};
export const COMMITMENT_SHORT: Record<CommitmentMode, string> = {
  WEEKEND_HACKATHON: "48h Hackathon",
  SIDE_PROJECT: "5-10 hrs/wk",
  OPEN_SOURCE: "OSS / Web",
};
export const COMMITMENT_OPTIONS = Object.keys(COMMITMENT_LABELS) as CommitmentMode[];

export const LOCATION_LABELS: Record<LocationMode, string> = {
  ONLINE: "Online",
  HYBRID: "Hybrid",
  IN_PERSON: "In-Person",
};
export const LOCATION_OPTIONS = Object.keys(LOCATION_LABELS) as LocationMode[];

export const TEAM_LOCATION_LABELS: Record<TeamLocation, string> = {
  ONLINE: "Online",
  CITY: "Same City",
  SAME_COLLEGE: "Same College",
};
export const TEAM_LOCATION_OPTIONS = Object.keys(TEAM_LOCATION_LABELS) as TeamLocation[];

export const TEAM_TYPE_LABELS: Record<TeamType, string> = {
  HACKATHON: "Hackathon Team",
  SIDE_PROJECT: "Website / Side Project",
};
export const TEAM_TYPE_OPTIONS = Object.keys(TEAM_TYPE_LABELS) as TeamType[];

export const TEAM_STATUS_LABELS: Record<TeamStatus, string> = {
  RECRUITING: "Recruiting",
  FULL: "Full",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  EXPIRED: "Expired",
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  BANNED: "Banned",
};

export const VOUCH_LABELS: Record<VouchBadge, string> = {
  ACTUALLY_SHIPPED: "Actually Shipped",
  CLUTCH_DEBUGGER: "Clutch Debugger",
  FAST_COMMUNICATOR: "Fast Communicator",
  STRONG_DESIGN_EYE: "Strong Design Eye",
};
export const VOUCH_OPTIONS = Object.keys(VOUCH_LABELS) as VouchBadge[];

/** For `z.enum(...)`, which needs a non-empty tuple type. */
export function asTuple<T extends string>(values: readonly T[]) {
  return values as unknown as [T, ...T[]];
}

export function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (options as readonly string[]).includes(value);
}
