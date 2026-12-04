"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pin, PinOff } from "lucide-react";
import { deleteTeam, setTeamFeatured, setTeamListingState } from "@/lib/actions/admin";
import { Dialog } from "@/components/ui/Dialog";
import { FormError } from "@/components/ui/EmptyState";

export function TeamModeration({
  team,
}: {
  team: { id: string; name: string; isFeatured: boolean; status: "RECRUITING" | "FULL" | "COMPLETED" | "ARCHIVED" };
}) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<"close" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) return setError(res.error ?? "Failed.");
      setConfirm(null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      <button
        type="button"
        className="btn-ghost btn-sm"
        disabled={isPending || team.status === "ARCHIVED"}
        onClick={() => run(() => setTeamFeatured(team.id, !team.isFeatured))}
        title={team.isFeatured ? "Unpin from top of board" : "Pin to top of board"}
      >
        {team.isFeatured ? <PinOff size={13} /> : <Pin size={13} />}
        {team.isFeatured ? "Unpin" : "Pin"}
      </button>
      {team.status === "ARCHIVED" ? (
        <button type="button" className="btn-ghost btn-sm" disabled={isPending} onClick={() => run(() => setTeamListingState(team.id, "RESTORE"))}>
          Restore
        </button>
      ) : (
        <button type="button" className="btn-ghost btn-sm" disabled={isPending} onClick={() => setConfirm("close")}>
          Close listing
        </button>
      )}
      <button type="button" className="btn-ghost btn-sm text-signal" disabled={isPending} onClick={() => setConfirm("delete")}>
        Delete
      </button>
      {error && !confirm ? <p className="w-full text-right text-xs text-signal">{error}</p> : null}

      <Dialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === "delete" ? `Delete ${team.name}?` : `Close ${team.name}?`}
        description={
          confirm === "delete"
            ? "Removes the team, its slots, requests, chat, checklist and vouches. This can't be undone."
            : "Archives the listing (e.g. spam or stale), removes it from the board and declines pending requests. You can restore it later."
        }
      >
        <FormError message={error} />
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setConfirm(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            disabled={isPending}
            onClick={() => run(() => (confirm === "delete" ? deleteTeam(team.id) : setTeamListingState(team.id, "ARCHIVED")))}
          >
            {isPending ? "Working…" : confirm === "delete" ? "Delete team" : "Close listing"}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
