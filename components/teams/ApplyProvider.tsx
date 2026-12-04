"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { FormError } from "@/components/ui/EmptyState";
import { applyToSlot } from "@/lib/actions/matching";
import { trackEvent } from "@/lib/analytics";
import { PITCH_MAX } from "@/lib/constants";
import type { ViewerContext } from "@/lib/types";
import { cn } from "@/lib/utils";

export type ApplyTarget = {
  slotId: string;
  roleTitle: string;
  role: string;
  requiredSkills: string[];
  teamId: string;
  teamName: string;
  leaderId: string;
};

type ApplyCtx = {
  viewer: ViewerContext;
  pendingSlotIds: Set<string>;
  openApply: (target: ApplyTarget) => void;
};

const Ctx = createContext<ApplyCtx | null>(null);

export function useApply() {
  return useContext(Ctx);
}

/** One apply dialog shared by every open-slot chip inside it. */
export function ApplyProvider({ viewer, children }: { viewer: ViewerContext; children: ReactNode }) {
  const [target, setTarget] = useState<ApplyTarget | null>(null);
  const [pending, setPending] = useState(() => new Set(viewer.pendingSlotIds));

  return (
    <Ctx.Provider value={{ viewer, pendingSlotIds: pending, openApply: setTarget }}>
      {children}
      <ApplyDialog
        target={target}
        viewer={viewer}
        onClose={() => setTarget(null)}
        onApplied={(slotId) => setPending((prev) => new Set(prev).add(slotId))}
      />
    </Ctx.Provider>
  );
}

function ApplyDialog({
  target,
  viewer,
  onClose,
  onApplied,
}: {
  target: ApplyTarget | null;
  viewer: ViewerContext;
  onClose: () => void;
  onApplied: (slotId: string) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pitch, setPitch] = useState("");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  function close() {
    onClose();
    setPitch("");
    setProjectId(null);
    setError(null);
    setDone(false);
  }

  function submit() {
    if (!target) return;
    setError(null);
    startTransition(async () => {
      const res = await applyToSlot({ slotId: target.slotId, pitch, pinnedProjectId: projectId });
      if (!res.ok) return setError(res.error);
      trackEvent("slot_applied", {
        team_id: target.teamId,
        slot_role: target.role,
        has_pinned_project: Boolean(projectId),
      });
      onApplied(target.slotId);
      setDone(true);
      router.refresh();
    });
  }

  return (
    <Dialog
      open={target !== null}
      onClose={close}
      title={done ? "Application sent" : `Apply: ${target?.roleTitle ?? ""}`}
      description={
        target ? (
        <>
          on <span className="font-medium text-ink">{target.teamName}</span>
          {target.requiredSkills.length ? (
            <span className="mt-2 flex flex-wrap gap-1">
              {target.requiredSkills.map((s) => (
                <span key={s} className="tag">
                  {s}
                </span>
              ))}
            </span>
          ) : null}
        </>
        ) : null
      }
    >
      {!target ? null : !viewer.signedIn ? (
        <div className="space-y-3">
          <p className="text-sm">Sign in to apply. It takes 20 seconds with GitHub or email.</p>
          <div className="flex gap-2">
            <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} className="btn-primary">
              Sign in
            </Link>
            <Link href={`/signup?callbackUrl=${encodeURIComponent(pathname)}`} className="btn-secondary">
              Create account
            </Link>
          </div>
        </div>
      ) : !viewer.canAct ? (
        <p className="text-sm text-warn">Your account is suspended, so you can&apos;t apply right now.</p>
      ) : done ? (
        <div className="space-y-4">
          <p className="text-sm">
            The team lead will see your pitch in their inbox. If they accept, the slot is yours and the team room unlocks.
          </p>
          <div className="flex gap-2">
            <Link href="/inbox?tab=sent" className="btn-secondary" onClick={close}>
              Track in inbox
            </Link>
            <button type="button" className="btn-ghost" onClick={close}>
              Keep browsing
            </button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <fieldset>
            <legend className="label">Pin a project as proof of work</legend>
            {viewer.projects.length ? (
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {[{ id: "", title: "No project" }, ...viewer.projects].map((p) => {
                  const selected = (projectId ?? "") === p.id;
                  return (
                    <label
                      key={p.id || "none"}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-sm",
                        selected ? "border-ink bg-canvas" : "border-line hover:border-ink/40",
                      )}
                    >
                      <input
                        type="radio"
                        name="pinned"
                        className="accent-signal"
                        checked={selected}
                        onChange={() => setProjectId(p.id || null)}
                      />
                      <span className={p.id ? "" : "text-muted"}>{p.title}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="rounded border border-dashed border-line px-3 py-2 text-sm text-muted">
                No projects yet.{" "}
                <Link href="/settings/profile#projects" className="text-ink underline underline-offset-2">
                  Add one
                </Link>{" "}
                — applications with proof of work get answered faster.
              </p>
            )}
          </fieldset>

          <div>
            <label htmlFor="pitch" className="label">
              Your pitch (2 lines)
            </label>
            <textarea
              id="pitch"
              rows={3}
              maxLength={PITCH_MAX}
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              placeholder="What you'd own on this team, and why you'll ship it."
              className="input resize-none"
              required
            />
            <p className="meta mt-1 text-right">
              {pitch.length}/{PITCH_MAX}
            </p>
          </div>

          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isPending || pitch.trim().length < 10}>
              {isPending ? "Sending…" : "Send application"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
