import type { BuilderRole, CommitmentMode, LocationMode, Prisma, TeamLocation, TeamStatus, TeamType } from "@/generated/prisma/client";
import { prisma } from "./prisma";
import { availableBuilderWhere } from "./availability";
import {
  COMMITMENT_OPTIONS,
  LOCATION_OPTIONS,
  ROLE_OPTIONS,
  TEAM_LOCATION_OPTIONS,
  TEAM_TYPE_OPTIONS,
  isOneOf,
} from "./constants";
import { normalizeTag } from "./utils";
import type { CurrentUser } from "./session";
import { ANONYMOUS_VIEWER, type ViewerContext } from "./types";

export type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

// ─── Filters ────────────────────────────────────────────────────────────────

export type BoardFilters = {
  role?: BuilderRole;
  stack?: string;
  location?: TeamLocation;
  type?: TeamType;
  lobby?: string;
  q?: string;
};

export type BuilderFilters = {
  role?: BuilderRole;
  stack?: string;
  commitment?: CommitmentMode;
  location?: LocationMode;
  city?: string;
  now?: boolean;
  q?: string;
};

export function parseBoardFilters(sp: SearchParams): BoardFilters {
  const role = first(sp.role);
  const location = first(sp.location);
  const type = first(sp.type);
  return {
    role: isOneOf(ROLE_OPTIONS, role) ? role : undefined,
    location: isOneOf(TEAM_LOCATION_OPTIONS, location) ? location : undefined,
    type: isOneOf(TEAM_TYPE_OPTIONS, type) ? type : undefined,
    stack: first(sp.stack)?.slice(0, 32),
    lobby: first(sp.lobby)?.slice(0, 64),
    q: first(sp.q)?.slice(0, 64),
  };
}

export function parseBuilderFilters(sp: SearchParams): BuilderFilters {
  const role = first(sp.role);
  const commitment = first(sp.commitment);
  const location = first(sp.location);
  return {
    role: isOneOf(ROLE_OPTIONS, role) ? role : undefined,
    commitment: isOneOf(COMMITMENT_OPTIONS, commitment) ? commitment : undefined,
    location: isOneOf(LOCATION_OPTIONS, location) ? location : undefined,
    stack: first(sp.stack)?.slice(0, 32),
    city: first(sp.city)?.slice(0, 48),
    now: first(sp.now) === "1",
    q: first(sp.q)?.slice(0, 64),
  };
}

// ─── Teams ──────────────────────────────────────────────────────────────────

export const teamCardInclude = {
  leader: { select: { id: true, name: true, username: true, image: true, isVerified: true } },
  lobby: { select: { id: true, name: true, slug: true, eventDate: true } },
  slots: {
    orderBy: { position: "asc" },
    include: { filledBy: { select: { id: true, name: true, username: true, image: true } } },
  },
} satisfies Prisma.TeamInclude;

export type TeamCardData = Prisma.TeamGetPayload<{ include: typeof teamCardInclude }>;

export async function getBoardTeams(
  filters: BoardFilters,
  opts: { limit?: number; lobbyId?: string; statuses?: TeamStatus[]; requireOpenSlot?: boolean } = {},
) {
  const { limit = 30, lobbyId, statuses = ["RECRUITING"], requireOpenSlot = true } = opts;
  const and: Prisma.TeamWhereInput[] = [{ status: { in: statuses } }, { leader: { status: "ACTIVE" } }];

  if (requireOpenSlot || filters.role) {
    and.push({ slots: { some: { status: "OPEN", ...(filters.role ? { role: filters.role } : {}) } } });
  }
  const tag = filters.stack ? normalizeTag(filters.stack) : null;
  if (tag) {
    and.push({
      OR: [{ techStack: { has: tag } }, { slots: { some: { status: "OPEN", requiredSkills: { has: tag } } } }],
    });
  }
  if (filters.location) and.push({ locationMode: filters.location });
  if (filters.type) and.push({ type: filters.type });
  if (filters.lobby) and.push({ lobby: { slug: filters.lobby } });
  if (lobbyId) and.push({ lobbyId });
  if (filters.q) {
    and.push({
      OR: [
        { name: { contains: filters.q, mode: "insensitive" } },
        { description: { contains: filters.q, mode: "insensitive" } },
      ],
    });
  }

  return prisma.team.findMany({
    where: { AND: and },
    include: teamCardInclude,
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
}

// ─── Builders ───────────────────────────────────────────────────────────────

export const builderCardSelect = {
  id: true,
  name: true,
  username: true,
  image: true,
  headline: true,
  college: true,
  city: true,
  primaryRole: true,
  secondaryRoles: true,
  skills: true,
  availabilityStatus: true,
  commitmentMode: true,
  locationPreference: true,
  availabilityExpiresAt: true,
  shipScore: true,
  isVerified: true,
  githubUsername: true,
} satisfies Prisma.UserSelect;

export type BuilderCardData = Prisma.UserGetPayload<{ select: typeof builderCardSelect }>;

export async function getBuilders(filters: BuilderFilters, opts: { limit?: number; lobbyId?: string } = {}) {
  const { limit = 30, lobbyId } = opts;
  const and: Prisma.UserWhereInput[] = [availableBuilderWhere()];

  if (filters.role) {
    and.push({ OR: [{ primaryRole: filters.role }, { secondaryRoles: { has: filters.role } }] });
  }
  const tag = filters.stack ? normalizeTag(filters.stack) : null;
  if (tag) and.push({ skills: { has: tag } });
  if (filters.commitment) and.push({ commitmentMode: filters.commitment });
  if (filters.location) and.push({ locationPreference: filters.location });
  if (filters.city) {
    and.push({
      OR: [
        { city: { contains: filters.city, mode: "insensitive" } },
        { college: { contains: filters.city, mode: "insensitive" } },
      ],
    });
  }
  if (filters.now) and.push({ availabilityStatus: "AVAILABLE_NOW" });
  if (filters.q) {
    and.push({
      OR: [
        { name: { contains: filters.q, mode: "insensitive" } },
        { username: { contains: filters.q, mode: "insensitive" } },
        { headline: { contains: filters.q, mode: "insensitive" } },
      ],
    });
  }
  if (lobbyId) and.push({ lobbies: { some: { id: lobbyId } } });

  return prisma.user.findMany({
    where: { AND: and },
    select: builderCardSelect,
    orderBy: [{ availabilityStatus: "asc" }, { shipScore: "desc" }, { updatedAt: "desc" }],
    take: limit,
  });
}

// ─── Counters ───────────────────────────────────────────────────────────────

export async function getBoardCounts() {
  const now = new Date();
  const [openSlots, availableBuilders, liveLobbies] = await Promise.all([
    prisma.teamSlot.count({ where: { status: "OPEN", team: { status: "RECRUITING", leader: { status: "ACTIVE" } } } }),
    prisma.user.count({ where: availableBuilderWhere(now) }),
    prisma.eventLobby.count({ where: { isArchived: false } }),
  ]);
  return { openSlots, availableBuilders, liveLobbies };
}

// ─── Matching ───────────────────────────────────────────────────────────────

/** Lazily expires invites past their 24h window so they stop blocking slots. */
export async function expireStaleRequests() {
  await prisma.matchRequest.updateMany({
    where: { status: "PENDING", expiresAt: { lt: new Date() } },
    data: { status: "EXPIRED" },
  });
}

export function receivedRequestsWhere(userId: string): Prisma.MatchRequestWhereInput {
  return {
    OR: [
      { type: "TEAM_INVITE", userId },
      { type: "USER_APPLICATION", slot: { team: { leaderId: userId } } },
    ],
  };
}

export async function getPendingInboxCount(userId: string) {
  return prisma.matchRequest.count({
    where: {
      AND: [
        receivedRequestsWhere(userId),
        { status: "PENDING" },
        { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      ],
    },
  });
}

/** Everything the board/directory needs to know about the viewer to render Apply / Invite controls. */
export async function getViewerContext(user: CurrentUser | null): Promise<ViewerContext> {
  if (!user) return ANONYMOUS_VIEWER;
  const [projects, memberships, pending, ledSlots] = await Promise.all([
    prisma.project.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.teamMember.findMany({ where: { userId: user.id }, select: { teamId: true } }),
    prisma.matchRequest.findMany({
      where: { userId: user.id, type: "USER_APPLICATION", status: "PENDING" },
      select: { slotId: true },
    }),
    prisma.teamSlot.findMany({
      where: { status: "OPEN", team: { leaderId: user.id, status: "RECRUITING" } },
      select: { id: true, roleTitle: true, team: { select: { id: true, name: true } } },
      orderBy: [{ team: { createdAt: "desc" } }, { position: "asc" }],
    }),
  ]);

  return {
    signedIn: true,
    canAct: user.status === "ACTIVE",
    userId: user.id,
    projects,
    memberTeamIds: memberships.map((m) => m.teamId),
    pendingSlotIds: pending.map((p) => p.slotId),
    inviteSlots: ledSlots.map((s) => ({
      slotId: s.id,
      teamId: s.team.id,
      teamName: s.team.name,
      roleTitle: s.roleTitle,
    })),
  };
}

export async function getActiveLobbies() {
  return prisma.eventLobby.findMany({
    where: { isArchived: false },
    select: { id: true, name: true, slug: true, eventDate: true, mode: true, isFeatured: true },
    orderBy: [{ isFeatured: "desc" }, { eventDate: { sort: "asc", nulls: "last" } }],
  });
}
