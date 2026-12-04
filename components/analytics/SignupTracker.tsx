"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

const COOKIE = "ss_signup";

/** Fires `user_signup` once, after either the credentials signup or a first GitHub sign-in sets the cookie. */
export function SignupTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const match = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
    if (!match) return;
    const method = decodeURIComponent(match.split("=")[1] ?? "unknown");
    document.cookie = `${COOKIE}=; Max-Age=0; path=/; SameSite=Lax`;
    trackEvent("user_signup", { method });
  }, [pathname]);

  return null;
}
