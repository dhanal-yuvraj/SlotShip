"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { respondToRequest, withdrawRequest } from "@/lib/actions/matching";
import { trackEvent } from "@/lib/analytics";

export function RespondButtons({
  requestId,
  type,
  role,
}: {
  requestId: string;
  type: "USER_APPLICATION" | "TEAM_INVITE";
  role: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [joinedTeam, setJoinedTeam] = useState<string | null>(null);

  function respond(decision: "ACCEPT" | "DECLINE") {
    setError(null);
    startTransition(async () => {
      const res = await respondToRequest({ requestId, decision });
      if (!res.ok) {
        setError(res.error);
        router.refresh();
        return;
      }
      if (res.data.accepted) {
        trackEvent("slot_filled", {
          team_id: res.data.teamId,
          slot_role: role,
          via: type === "USER_APPLICATION" ? "application" : "invite",
        });
        setJoinedTeam(res.data.teamId);
      }
      router.refresh();
    });
  }

  if (joinedTeam) {
    return (
      <Link href={`/teams/${joinedTeam}/chat`} className="btn-primary btn-sm">
        Slot filled — open team room
      </Link>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <div className="flex gap-2">
        <button type="button" className="btn-ghost btn-sm" disabled={isPending} onClick={() => respond("DECLINE")}>
          Decline
        </button>
        <button type="button" className="btn-primary btn-sm" disabled={isPending} onClick={() => respond("ACCEPT")}>
          {isPending ? "Saving…" : type === "USER_APPLICATION" ? "Accept & fill slot" : "Accept invite"}
        </button>
      </div>
      {error ? <p className="text-xs text-signal">{error}</p> : null}
    </div>
  );
}

export function WithdrawButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className="btn-ghost btn-sm text-muted"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const res = await withdrawRequest(requestId);
            if (!res.ok) setError(res.error);
            router.refresh();
          })
        }
      >
        Withdraw
      </button>
      {error ? <p className="text-xs text-signal">{error}</p> : null}
    </div>
  );
}
