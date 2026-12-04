"use client";

import { useEffect, useState } from "react";
import { countdown } from "@/lib/time";
import { cn } from "@/lib/utils";

/** Live mono countdown. Turns amber under 48h, muted once past. */
export function Countdown({
  target,
  suffix = "left",
  endedLabel = "Ended",
  className,
}: {
  target: Date | string;
  suffix?: string;
  endedLabel?: string;
  className?: string;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const c = countdown(target, now);
  return (
    <span
      suppressHydrationWarning
      className={cn("font-mono tabular-nums", c.past ? "text-muted" : c.urgent ? "text-warn" : "text-ink", className)}
    >
      {c.past ? endedLabel : `${c.label}${suffix ? ` ${suffix}` : ""}`}
    </span>
  );
}
