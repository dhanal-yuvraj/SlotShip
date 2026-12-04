"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, UserPlus } from "lucide-react";
import { toggleLobbyMembership } from "@/lib/actions/lobbies";

export function JoinLobbyButton({
  lobbyId,
  joined: initiallyJoined,
  signedIn,
  available,
}: {
  lobbyId: string;
  joined: boolean;
  signedIn: boolean;
  available: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [joined, setJoined] = useState(initiallyJoined);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} className="btn-secondary">
        <UserPlus size={14} /> Join as solo builder
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={isPending}
        className={joined ? "btn-secondary" : "btn-primary"}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await toggleLobbyMembership(lobbyId);
            if (!res.ok) return setError(res.error);
            setJoined(res.data.joined);
            router.refresh();
          })
        }
      >
        {joined ? <Check size={14} /> : <UserPlus size={14} />}
        {joined ? "You're in this lobby" : "Join as solo builder"}
      </button>
      {joined && !available ? (
        <p className="text-xs text-warn">
          You&apos;re not shown until you{" "}
          <Link href="/settings/profile#availability" className="underline">
            set availability
          </Link>
          .
        </p>
      ) : null}
      {error ? <p className="text-xs text-signal">{error}</p> : null}
    </div>
  );
}
