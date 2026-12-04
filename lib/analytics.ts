import posthog from "posthog-js";
import { sendGAEvent } from "@next/third-parties/google";

/**
 * Funnel milestones tracked across GA4 + PostHog.
 * Raw page views/clicks never touch Postgres — GA4, PostHog and Clarity own that.
 */
export type FunnelEvent =
  | "user_signup"
  | "availability_updated"
  | "github_repos_synced"
  | "team_created"
  | "slot_applied"
  | "builder_invited"
  | "slot_filled"
  | "share_card_copied"
  | "directory_filtered";

const GA_ENABLED = Boolean(process.env.NEXT_PUBLIC_GA_ID);
const POSTHOG_ENABLED = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY);

function posthogReady() {
  return POSTHOG_ENABLED && typeof window !== "undefined" && Boolean(posthog.__loaded);
}

/** Forwards an event to GA4 and PostHog. Safe to call anywhere on the client; never throws. */
export function trackEvent(eventName: FunnelEvent | (string & {}), properties: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  if (GA_ENABLED) {
    try {
      sendGAEvent("event", eventName, properties);
    } catch {
      /* analytics must never break the product */
    }
  }
  if (posthogReady()) {
    try {
      posthog.capture(eventName, properties);
    } catch {
      /* ignore */
    }
  }
}

export function identifyAnalyticsUser(userId: string, traits: Record<string, unknown>) {
  if (!posthogReady()) return;
  try {
    posthog.identify(userId, traits);
  } catch {
    /* ignore */
  }
}

export function resetAnalytics() {
  if (!posthogReady()) return;
  try {
    posthog.reset();
  } catch {
    /* ignore */
  }
}
