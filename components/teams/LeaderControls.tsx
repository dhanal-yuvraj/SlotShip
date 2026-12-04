"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import type { BuilderRole } from "@/generated/prisma/client";
import { addSlot, removeSlot, reopenSlot, setTeamStatus } from "@/lib/actions/teams";
import { ROLE_LABELS, ROLE_OPTIONS } from "@/lib/constants";
import { TagInput } from "@/components/ui/TagInput";
import { FormError } from "@/components/ui/EmptyState";
import { Dialog } from "@/components/ui/Dialog";

export function SlotRowActions({ slotId, status, isOwnSlot }: { slotId: string; status: "OPEN" | "FILLED"; isOwnSlot: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (isOwnSlot) return null;

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      else router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-1">
      {status === "OPEN" ? (
        <button
          type="button"
          className="btn-ghost btn-sm text-muted"
          disabled={isPending}
          onClick={() => run(() => removeSlot(slotId))}
          title="Remove this open slot"
        >
          <Trash2 size={13} /> Remove
        </button>
      ) : (
        <button
          type="button"
          className="btn-ghost btn-sm text-muted"
          disabled={isPending}
          onClick={() => {
            if (confirm("Reopen this slot? The teammate will be removed from the roster.")) run(() => reopenSlot(slotId));
          }}
          title="Teammate dropped out? Reopen the slot."
        >
          <RotateCcw size={13} /> Reopen
        </button>
      )}
      {error ? <span className="text-xs text-signal">{error}</span> : null}
    </div>
  );
}

export function AddSlotForm({ teamId }: { teamId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<BuilderRole>("FRONTEND");
  const [title, setTitle] = useState(ROLE_LABELS.FRONTEND);
  const [skills, setSkills] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) {
    return (
      <button type="button" className="btn-secondary btn-sm" onClick={() => setOpen(true)}>
        <Plus size={13} /> Add slot
      </button>
    );
  }

  return (
    <form
      className="card space-y-3 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const res = await addSlot({ teamId, role, roleTitle: title, requiredSkills: skills });
          if (!res.ok) return setError(res.error);
          setOpen(false);
          setSkills([]);
          router.refresh();
        });
      }}
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[9rem_1fr]">
        <select
          aria-label="Role"
          className="input h-9 py-0 text-[13px]"
          value={role}
          onChange={(e) => {
            const r = e.target.value as BuilderRole;
            setRole(r);
            setTitle(ROLE_LABELS[r]);
          }}
        >
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        <input
          aria-label="Slot title"
          className="input h-9 font-mono text-[13px]"
          value={title}
          maxLength={40}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <TagInput value={skills} onChange={setSkills} placeholder="Required skills (optional)" max={6} />
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button type="submit" className="btn-primary btn-sm" disabled={isPending}>
          {isPending ? "Adding…" : "Add open slot"}
        </button>
      </div>
    </form>
  );
}

export function TeamStatusControls({ teamId, status }: { teamId: string; status: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<"COMPLETED" | "ARCHIVED" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(next: "COMPLETED" | "ARCHIVED" | "RECRUITING") {
    setError(null);
    startTransition(async () => {
      const res = await setTeamStatus(teamId, next);
      if (!res.ok) return setError(res.error);
      setConfirming(null);
      router.refresh();
    });
  }

  const copy = {
    COMPLETED: {
      title: "Mark as completed?",
      body: "The team leaves the board, pending requests are declined, everyone's Ship Score goes up, and peer vouches unlock.",
      cta: "Mark completed",
    },
    ARCHIVED: {
      title: "Archive this team?",
      body: "It leaves the board and pending requests are declined. You can reopen it later.",
      cta: "Archive",
    },
  };

  return (
    <div className="space-y-2">
      {status === "COMPLETED" || status === "ARCHIVED" ? (
        <button type="button" className="btn-secondary btn-sm w-full" disabled={isPending} onClick={() => run("RECRUITING")}>
          <RotateCcw size={13} /> Reopen team
        </button>
      ) : (
        <>
          <button type="button" className="btn-secondary btn-sm w-full" onClick={() => setConfirming("COMPLETED")}>
            We shipped — mark completed
          </button>
          <button type="button" className="btn-ghost btn-sm w-full text-muted" onClick={() => setConfirming("ARCHIVED")}>
            Archive listing
          </button>
        </>
      )}
      <FormError message={error} />
      <Dialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title={confirming ? copy[confirming].title : ""}
        description={confirming ? copy[confirming].body : null}
      >
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setConfirming(null)}>
            Cancel
          </button>
          <button
            type="button"
            className={confirming === "ARCHIVED" ? "btn-danger" : "btn-primary"}
            disabled={isPending}
            onClick={() => confirming && run(confirming)}
          >
            {isPending ? "Saving…" : confirming ? copy[confirming].cta : ""}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
