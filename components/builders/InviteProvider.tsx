"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { Send } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { FormError } from "@/components/ui/EmptyState";
import { inviteBuilder } from "@/lib/actions/matching";
import { trackEvent } from "@/lib/analytics";
import { INVITE_TTL_HOURS, PITCH_MAX } from "@/lib/constants";
import type { ViewerContext } from "@/lib/types";
import { cn } from "@/lib/utils";

type InviteTarget = { id: string; name: string; primaryRole: string | null };
type InviteCtx = { viewer: ViewerContext; openInvite: (b: InviteTarget) => void };

const Ctx = createContext<InviteCtx | null>(null);

export function InviteProvider({ viewer, children }: { viewer: ViewerContext; children: ReactNode }) {
  const [target, setTarget] = useState<InviteTarget | null>(null);
  return (
    <Ctx.Provider value={{ viewer, openInvite: setTarget }}>
      {children}
      <InviteDialog target={target} viewer={viewer} onClose={() => setTarget(null)} />
    </Ctx.Provider>
  );
}

export function InviteButton({
  builder,
  className,
}: {
  builder: InviteTarget;
  className?: string;
}) {
  const ctx = useContext(Ctx);
  if (!ctx || ctx.viewer.userId === builder.id) return null;
  return (
    <button type="button" onClick={() => ctx.openInvite(builder)} className={cn("btn-secondary btn-sm", className)}>
      <Send size={12} /> Invite to slot
    </button>
  );
}

function InviteDialog({
  target,
  viewer,
  onClose,
}: {
  target: InviteTarget | null;
  viewer: ViewerContext;
  onClose: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [slotId, setSlotId] = useState<string>("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  function close() {
    onClose();
    setSlotId("");
    setMessage("");
    setError(null);
    setSent(false);
  }

  const chosen = slotId || viewer.inviteSlots[0]?.slotId || "";

  function submit() {
    if (!target || !chosen) return;
    setError(null);
    startTransition(async () => {
      const res = await inviteBuilder({ slotId: chosen, builderId: target.id, message });
      if (!res.ok) return setError(res.error);
      const slot = viewer.inviteSlots.find((s) => s.slotId === chosen);
      trackEvent("builder_invited", { team_id: slot?.teamId, builder_role: target.primaryRole });
      setSent(true);
      router.refresh();
    });
  }

  return (
    <Dialog
      open={target !== null}
      onClose={close}
      title={sent ? "Invite sent" : `Invite ${target?.name ?? ""}`}
      description={sent ? null : `Direct slot invites expire after ${INVITE_TTL_HOURS} hours so they never block a slot.`}
    >
      {!target ? null : !viewer.signedIn ? (
        <div className="space-y-3">
          <p className="text-sm">Sign in and post a team with open slots to invite builders.</p>
          <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} className="btn-primary">
            Sign in
          </Link>
        </div>
      ) : !viewer.canAct ? (
        <p className="text-sm text-warn">Your account is suspended, so you can&apos;t send invites right now.</p>
      ) : viewer.inviteSlots.length === 0 ? (
        <div className="space-y-3">
          <p className="text-sm">You need to lead a recruiting team with at least one open slot to send an invite.</p>
          <Link href="/teams/new" className="btn-primary">
            Post open slots
          </Link>
        </div>
      ) : sent ? (
        <div className="space-y-4">
          <p className="text-sm">
            {target.name} has {INVITE_TTL_HOURS} hours to accept. If they do, the slot fills and they join your team room.
          </p>
          <div className="flex gap-2">
            <Link href="/inbox?tab=sent" className="btn-secondary" onClick={close}>
              View sent invites
            </Link>
            <button type="button" className="btn-ghost" onClick={close}>
              Done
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
          <div>
            <label htmlFor="invite-slot" className="label">
              Slot
            </label>
            <select id="invite-slot" className="input" value={chosen} onChange={(e) => setSlotId(e.target.value)}>
              {viewer.inviteSlots.map((s) => (
                <option key={s.slotId} value={s.slotId}>
                  {s.teamName} — {s.roleTitle}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="invite-msg" className="label">
              Note
            </label>
            <textarea
              id="invite-msg"
              rows={3}
              maxLength={PITCH_MAX}
              className="input resize-none"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Why them, what they'd own, and the time commitment."
              required
            />
            <p className="meta mt-1 text-right">
              {message.length}/{PITCH_MAX}
            </p>
          </div>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isPending || message.trim().length < 10}>
              {isPending ? "Sending…" : "Send invite"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
