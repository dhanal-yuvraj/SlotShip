"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/teams", label: "Slots" },
  { href: "/builders", label: "Builders" },
  { href: "/lobbies", label: "Lobbies" },
  { href: "/inbox", label: "Inbox" },
];

export function NavLinks({ inboxCount, className }: { inboxCount: number; className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={cn("flex items-center gap-1", className)} aria-label="Main">
      {LINKS.map((l) => {
        const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 text-sm transition-colors",
              active ? "bg-ink text-white" : "text-ink hover:bg-canvas",
            )}
          >
            {l.label}
            {l.href === "/inbox" && inboxCount > 0 ? (
              <span className="rounded-sm bg-signal px-1 font-mono text-[10px] leading-4 text-white">
                {inboxCount > 9 ? "9+" : inboxCount}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
