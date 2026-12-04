"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutGrid, Users, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/teams", label: "Teams & slots", icon: UsersRound },
  { href: "/admin/lobbies", label: "Event lobbies", icon: CalendarDays },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-sm px-2.5 py-2 text-sm",
              active ? "bg-ink text-white" : "text-ink hover:bg-surface",
            )}
          >
            <Icon size={15} strokeWidth={1.75} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
