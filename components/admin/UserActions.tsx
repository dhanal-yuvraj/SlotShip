"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteUser, setUserRole, setUserStatus, setUserVerified } from "@/lib/actions/admin";
import { Dialog } from "@/components/ui/Dialog";
import { FormError } from "@/components/ui/EmptyState";

type Row = {
  id: string;
  username: string;
  name: string | null;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED" | "BANNED";
  isVerified: boolean;
};

/** Per-user moderation controls, in a modal so nothing gets clipped by the scrolling table. */
export function UserActions({ user, isSelf }: { user: Row; isSelf: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"menu" | "delete">("menu");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function close() {
    setOpen(false);
    setStep("menu");
    setTyped("");
    setError(null);
  }

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, closeAfter = false) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) return setError(res.error ?? "Failed.");
      if (closeAfter) close();
      router.refresh();
    });
  }

  const action = "btn-secondary btn-sm w-full justify-start";

  return (
    <>
      <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(true)}>
        Manage
      </button>
      <Dialog
        open={open}
        onClose={close}
        title={step === "menu" ? (user.name ?? user.username) : "Permanently delete user?"}
        description={
          step === "menu" ? (
            <span className="font-mono">
              @{user.username} · {user.role} · {user.status}
              {user.isVerified ? " · VERIFIED" : ""}
            </span>
          ) : (
            <>
              This removes <span className="font-mono text-ink">@{user.username}</span>, their projects, the teams they
              lead, messages and vouches. Slots they filled on other teams reopen. This can&apos;t be undone.
            </>
          )
        }
      >
        {step === "menu" ? (
          <div className="space-y-2">
            {isSelf ? <p className="text-xs text-warn">This is you — role, status and delete are locked.</p> : null}
            <Link href={`/u/${user.username}`} className={action}>
              View profile
            </Link>
            <button type="button" className={action} disabled={isPending} onClick={() => run(() => setUserVerified(user.id, !user.isVerified))}>
              {user.isVerified ? "Remove VERIFIED badge" : "Grant VERIFIED badge"}
            </button>
            <button
              type="button"
              className={action}
              disabled={isPending || isSelf}
              onClick={() => run(() => setUserRole(user.id, user.role === "ADMIN" ? "USER" : "ADMIN"))}
            >
              {user.role === "ADMIN" ? "Demote to USER" : "Promote to ADMIN"}
            </button>
            <div className="grid grid-cols-2 gap-2 border-t border-line pt-2">
              {user.status === "ACTIVE" ? (
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={isPending || isSelf}
                  onClick={() => run(() => setUserStatus(user.id, "SUSPENDED"))}
                >
                  Suspend
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={isPending || isSelf}
                  onClick={() => run(() => setUserStatus(user.id, "ACTIVE"))}
                >
                  {user.status === "BANNED" ? "Unban" : "Unsuspend"}
                </button>
              )}
              <button
                type="button"
                className="btn-danger btn-sm"
                disabled={isPending || isSelf || user.status === "BANNED"}
                onClick={() => run(() => setUserStatus(user.id, "BANNED"))}
              >
                Ban
              </button>
            </div>
            <button type="button" className="btn-danger btn-sm w-full" disabled={isSelf} onClick={() => setStep("delete")}>
              Permanently delete…
            </button>
            <FormError message={error} />
          </div>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => deleteUser(user.id, typed), true);
            }}
          >
            <label htmlFor={`del-${user.id}`} className="label">
              Type {user.username} to confirm
            </label>
            <input
              id={`del-${user.id}`}
              className="input font-mono"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
            />
            <FormError message={error} />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setStep("menu")}>
                Back
              </button>
              <button type="submit" className="btn-danger" disabled={isPending || typed !== user.username}>
                {isPending ? "Deleting…" : "Delete forever"}
              </button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
