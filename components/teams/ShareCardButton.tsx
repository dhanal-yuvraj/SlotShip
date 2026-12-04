"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/**
 * Copies the team link. WhatsApp / LinkedIn / X unfurl it into the /api/og/team/[id] share card.
 * On phones it opens the native share sheet instead.
 */
export function ShareCardButton({
  teamId,
  teamName,
  openSlots,
  className,
  variant = "ghost",
}: {
  teamId: string;
  teamName: string;
  openSlots: number;
  className?: string;
  variant?: "ghost" | "secondary";
}) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${window.location.origin}/teams/${teamId}`;
    const text =
      openSlots > 0
        ? `${teamName} has ${openSlots} open slot${openSlots === 1 ? "" : "s"} on SlotShip`
        : `${teamName} on SlotShip`;
    let method: "native" | "clipboard" = "clipboard";
    try {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (coarse && typeof navigator.share === "function") {
        await navigator.share({ title: teamName, text, url });
        method = "native";
      } else {
        await navigator.clipboard.writeText(`${text}: ${url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
      trackEvent("share_card_copied", { team_id: teamId, method, open_slots: openSlots });
    } catch {
      /* user dismissed the share sheet or clipboard was blocked */
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className={cn(variant === "ghost" ? "btn-ghost" : "btn-secondary", "btn-sm", className)}
      aria-live="polite"
    >
      {copied ? <Check size={13} /> : <Share2 size={13} />}
      {copied ? "Link copied" : "Copy Share Card"}
    </button>
  );
}
