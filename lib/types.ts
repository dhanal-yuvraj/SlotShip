// Client-safe shapes passed from server components into interactive islands.

export type ViewerProject = { id: string; title: string };

export type InviteSlotOption = {
  slotId: string;
  teamId: string;
  teamName: string;
  roleTitle: string;
};

export type ViewerContext = {
  signedIn: boolean;
  /** Signed in and ACTIVE (suspended accounts are read-only). */
  canAct: boolean;
  userId: string | null;
  projects: ViewerProject[];
  memberTeamIds: string[];
  pendingSlotIds: string[];
  inviteSlots: InviteSlotOption[];
};

export const ANONYMOUS_VIEWER: ViewerContext = {
  signedIn: false,
  canAct: false,
  userId: null,
  projects: [],
  memberTeamIds: [],
  pendingSlotIds: [],
  inviteSlots: [],
};
