"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { signOutAction } from "@/lib/actions/auth";
import { resetAnalytics } from "@/lib/analytics";

export function UserMenu({
  user,
}: {
  user: { name: string | null; username: string; image: string | null; isAdmin: boolean; suspended: boolean };
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "block w-full px-3 py-2 text-left text-sm hover:bg-canvas";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-1.5 rounded-sm border border-transparent p-0.5 hover:border-line"
      >
        <Avatar name={user.name} image={user.image} size={28} />
        <ChevronDown size={14} className="text-muted" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-md border border-ink bg-surface shadow-hard"
        >
          <div className="border-b border-line px-3 py-2.5">
            <p className="truncate text-sm font-medium">{user.name ?? user.username}</p>
            <p className="meta truncate normal-case tracking-normal">@{user.username}</p>
            {user.suspended ? <p className="mt-1 text-xs text-warn">Account suspended — read only</p> : null}
          </div>
          <Link href={`/u/${user.username}`} className={item} onClick={() => setOpen(false)} role="menuitem">
            Public profile
          </Link>
          <Link href="/settings/profile" className={item} onClick={() => setOpen(false)} role="menuitem">
            Profile & availability
          </Link>
          <Link href="/inbox?tab=teams" className={item} onClick={() => setOpen(false)} role="menuitem">
            My teams
          </Link>
          {user.isAdmin ? (
            <Link href="/admin" className={`${item} border-t border-line font-medium`} onClick={() => setOpen(false)} role="menuitem">
              Admin dashboard
            </Link>
          ) : null}
          <form action={signOutAction} onSubmit={() => resetAnalytics()} className="border-t border-line">
            <button type="submit" className={`${item} text-signal`} role="menuitem">
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
