"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { LocationMode } from "@/generated/prisma/client";
import { deleteLobby, saveLobby, setLobbyFlag } from "@/lib/actions/admin";
import { LOCATION_LABELS, LOCATION_OPTIONS } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Dialog } from "@/components/ui/Dialog";
import { FormError } from "@/components/ui/EmptyState";

export type AdminLobby = {
  id: string;
  name: string;
  slug: string;
  description: string;
  eventDate: string | null;
  mode: LocationMode;
  location: string | null;
  websiteUrl: string | null;
  isFeatured: boolean;
  isArchived: boolean;
  teamCount: number;
  builderCount: number;
};

type Draft = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  eventDate: string; // datetime-local
  mode: LocationMode;
  location: string;
  websiteUrl: string;
  isFeatured: boolean;
};

const EMPTY: Draft = { name: "", slug: "", description: "", eventDate: "", mode: "ONLINE", location: "", websiteUrl: "", isFeatured: false };

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function LobbiesManager({ lobbies }: { lobbies: AdminLobby[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminLobby | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function edit(l: AdminLobby) {
    setError(null);
    setDraft({
      id: l.id,
      name: l.name,
      slug: l.slug,
      description: l.description,
      eventDate: l.eventDate ? toLocalInput(l.eventDate) : "",
      mode: l.mode,
      location: l.location ?? "",
      websiteUrl: l.websiteUrl ?? "",
      isFeatured: l.isFeatured,
    });
  }

  function save() {
    if (!draft) return;
    setError(null);
    startTransition(async () => {
      const res = await saveLobby({
        ...draft,
        eventDate: draft.eventDate ? new Date(draft.eventDate).toISOString() : null,
      });
      if (!res.ok) return setError(res.error);
      setDraft(null);
      router.refresh();
    });
  }

  function flag(id: string, key: "isFeatured" | "isArchived", value: boolean) {
    setRowError(null);
    startTransition(async () => {
      const res = await setLobbyFlag(id, key, value);
      if (!res.ok) setRowError(res.error);
      router.refresh();
    });
  }

  function removeLobby() {
    if (!deleteTarget) return;
    setDeleteError(null);
    startTransition(async () => {
      const res = await deleteLobby(deleteTarget.id);
      if (!res.ok) return setDeleteError(res.error);
      setDeleteTarget(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <button type="button" className="btn-primary" onClick={() => setDraft({ ...EMPTY })}>
        <Plus size={14} /> New lobby
      </button>
      {rowError ? <FormError message={rowError} /> : null}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              {["Lobby", "Date", "Mode", "Teams", "Solo", "Featured", "Status", ""].map((h) => (
                <th key={h} className="meta px-3 py-2.5 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lobbies.map((l) => (
              <tr key={l.id} className={cn("border-b border-line last:border-0", l.isArchived && "text-muted")}>
                <td className="px-3 py-2.5">
                  <a href={`/lobbies/${l.slug}`} className="font-medium hover:underline">
                    {l.name}
                  </a>
                  <p className="font-mono text-[11px] text-muted">/{l.slug}</p>
                </td>
                <td className="px-3 py-2.5 font-mono text-[12px]">{l.eventDate ? formatDate(l.eventDate) : "Ongoing"}</td>
                <td className="px-3 py-2.5">{LOCATION_LABELS[l.mode]}</td>
                <td className="px-3 py-2.5 font-mono tabular-nums">{l.teamCount}</td>
                <td className="px-3 py-2.5 font-mono tabular-nums">{l.builderCount}</td>
                <td className="px-3 py-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-signal"
                      checked={l.isFeatured}
                      disabled={isPending || l.isArchived}
                      onChange={(e) => flag(l.id, "isFeatured", e.target.checked)}
                    />
                    <span className="sr-only">Featured</span>
                  </label>
                </td>
                <td className="px-3 py-2.5">
                  <span className={l.isArchived ? "pill border-line text-muted" : "pill border-go/30 bg-go-tint text-go"}>
                    {l.isArchived ? "Archived" : "Live"}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right">
                  <div className="flex justify-end gap-1">
                    <button type="button" className="btn-ghost btn-sm" onClick={() => edit(l)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      disabled={isPending}
                      onClick={() => flag(l.id, "isArchived", !l.isArchived)}
                    >
                      {l.isArchived ? "Unarchive" : "Archive"}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost btn-sm text-signal"
                      disabled={isPending}
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(l);
                      }}
                      aria-label={`Delete ${l.name}`}
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {lobbies.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-10 text-center text-muted">
                  No lobbies yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <>
          <Dialog open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Edit lobby" : "New lobby"} className="max-w-xl">
            {draft ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="lb-name">
                    Name
                  </label>
                  <input id="lb-name" className="input" value={draft.name} required maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="lb-slug">
                    Slug <span className="normal-case tracking-normal">(auto if blank)</span>
                  </label>
                  <input id="lb-slug" className="input font-mono text-[13px]" value={draft.slug} maxLength={48} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="lb-date">
                    Event date
                  </label>
                  <input
                    id="lb-date"
                    type="datetime-local"
                    className="input font-mono text-[13px]"
                    value={draft.eventDate}
                    onChange={(e) => setDraft({ ...draft, eventDate: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="lb-desc">
                    Description
                  </label>
                  <textarea
                    id="lb-desc"
                    rows={3}
                    className="input resize-none"
                    value={draft.description}
                    required
                    maxLength={500}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="lb-mode">
                    Mode
                  </label>
                  <select id="lb-mode" className="input" value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value as LocationMode })}>
                    {LOCATION_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {LOCATION_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="lb-loc">
                    Location
                  </label>
                  <input id="lb-loc" className="input" value={draft.location} maxLength={80} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="lb-url">
                    Website
                  </label>
                  <input id="lb-url" className="input font-mono text-[13px]" value={draft.websiteUrl} onChange={(e) => setDraft({ ...draft, websiteUrl: e.target.value })} />
                </div>
                <label className="inline-flex items-center gap-2 text-sm sm:col-span-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-signal"
                    checked={draft.isFeatured}
                    onChange={(e) => setDraft({ ...draft, isFeatured: e.target.checked })}
                  />
                  Featured (shown first on the homepage rail and /lobbies)
                </label>
              </div>
              <FormError message={error} />
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={isPending}>
                  {isPending ? "Saving…" : draft.id ? "Save lobby" : "Create lobby"}
                </button>
              </div>
            </form>
            ) : null}
          </Dialog>
          <Dialog
            open={deleteTarget !== null}
            onClose={() => setDeleteTarget(null)}
            title="Delete event lobby?"
            description="This cannot be undone. Teams will remain but be detached from the lobby."
          >
            {deleteTarget ? (
              <div className="space-y-4">
                <p className="text-sm">
                  Permanently delete <strong>{deleteTarget.name}</strong>? Builder memberships in this lobby will also be removed.
                </p>
                <FormError message={deleteError} />
                <div className="flex justify-end gap-2">
                  <button type="button" className="btn-ghost" onClick={() => setDeleteTarget(null)} disabled={isPending}>
                    Cancel
                  </button>
                  <button type="button" className="btn-primary" onClick={removeLobby} disabled={isPending}>
                    {isPending ? "Deleting…" : "Delete lobby"}
                  </button>
                </div>
              </div>
            ) : null}
          </Dialog>
      </>
    </div>
  );
}
