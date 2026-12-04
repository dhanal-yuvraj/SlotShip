"use client";

import posthog from "posthog-js";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { identifyAnalyticsUser, resetAnalytics } from "@/lib/analytics";

export type AnalyticsUser = { id: string; primaryRole: string | null; city: string | null } | null;

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

function ensurePosthog() {
  if (!POSTHOG_KEY || typeof window === "undefined" || posthog.__loaded) return;
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    capture_pageview: false, // App Router navigations are captured manually below
    capture_pageleave: true,
    person_profiles: "identified_only",
  });
}

function PageviewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!POSTHOG_KEY || !pathname) return;
    ensurePosthog();
    const query = searchParams?.toString();
    const url = window.location.origin + pathname + (query ? `?${query}` : "");
    posthog.capture("$pageview", { $current_url: url });
  }, [pathname, searchParams]);

  return null;
}

export function PostHogProvider({ user, children }: { user: AnalyticsUser; children: ReactNode }) {
  const identifiedAs = useRef<string | null>(null);

  useEffect(() => {
    if (!POSTHOG_KEY) return;
    ensurePosthog();
    if (user) {
      if (identifiedAs.current !== user.id) {
        identifyAnalyticsUser(user.id, { role: user.primaryRole, city: user.city });
        identifiedAs.current = user.id;
      }
    } else if (identifiedAs.current || posthog.get_property("$user_state") === "identified") {
      // Signed out (soft navigation or fresh load with a stale identified profile)
      resetAnalytics();
      identifiedAs.current = null;
    }
  }, [user]);

  return (
    <>
      {POSTHOG_KEY ? (
        <Suspense fallback={null}>
          <PageviewTracker />
        </Suspense>
      ) : null}
      {children}
    </>
  );
}
