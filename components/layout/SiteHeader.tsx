import Link from "next/link";
import { Plus } from "lucide-react";
import type { CurrentUser } from "@/lib/session";
import { NavLinks } from "./NavLinks";
import { UserMenu } from "./UserMenu";

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="SlotShip home">
      <span className="grid h-5 w-5 grid-cols-2 gap-[2px]" aria-hidden>
        <span className="rounded-[1px] bg-ink" />
        <span className="rounded-[1px] bg-signal" />
        <span className="rounded-[1px] bg-ink" />
        <span className="rounded-[1px] border border-ink" />
      </span>
      <span className="font-display text-[17px] font-bold tracking-display">SlotShip</span>
    </Link>
  );
}

export function SiteHeader({ user, inboxCount }: { user: CurrentUser | null; inboxCount: number }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Wordmark />
          <NavLinks inboxCount={inboxCount} className="hidden md:flex" />
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/teams/new" className="btn-primary btn-sm hidden sm:inline-flex">
                <Plus size={14} /> Post slots
              </Link>
              <UserMenu
                user={{
                  name: user.name,
                  username: user.username,
                  image: user.image,
                  isAdmin: user.role === "ADMIN",
                  suspended: user.status === "SUSPENDED",
                }}
              />
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/signup" className="btn-secondary btn-sm">
                Join
              </Link>
            </>
          )}
        </div>
      </div>
      {/* Mobile: horizontally scrolling nav row */}
      <div className="no-scrollbar overflow-x-auto border-t border-line px-3 py-1.5 md:hidden">
        <NavLinks inboxCount={inboxCount} />
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="meta">SlotShip · a directory for builders who ship</p>
        <div className="flex gap-4">
          <Link href="/lobbies" className="hover:text-ink">
            Event lobbies
          </Link>
          <Link href="/teams/new" className="hover:text-ink">
            Post open slots
          </Link>
          <Link href="/settings/profile#availability" className="hover:text-ink">
            Set availability
          </Link>
        </div>
      </div>
    </footer>
  );
}
