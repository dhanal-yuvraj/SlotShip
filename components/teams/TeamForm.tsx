"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Check, LockOpen, Plus, Trash2 } from "lucide-react";
import type { BuilderRole, TeamLocation, TeamType } from "@/generated/prisma/client";
import { createTeam, updateTeam } from "@/lib/actions/teams";
import { trackEvent } from "@/lib/analytics";
import {
  MAX_SLOTS,
  ROLE_LABELS,
  ROLE_OPTIONS,
  TEAM_LOCATION_LABELS,
  TEAM_LOCATION_OPTIONS,
  TEAM_TYPE_LABELS,
  TEAM_TYPE_OPTIONS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { TagInput } from "@/components/ui/TagInput";
import { FormError } from "@/components/ui/EmptyState";

type Fill = "OPEN" | "ME" | "OFFLINE";
type SlotRow = { key: number; role: BuilderRole; roleTitle: string; titleEdited: boolean; requiredSkills: string[]; fill: Fill };

export type TeamFormInitial = {
  id?: string;
  type: TeamType;
  name: string;
  description: string;
  lobbyId: string | null;
  locationMode: TeamLocation;
  city: string;
  college: string;
  deadline: string | null; // ISO
  techStack: string[];
};

const FILL_LABELS: Record<Fill, string> = { OPEN: "Open", ME: "Me", OFFLINE: "Filled" };

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

let rowKey = 0;
const newRow = (role: BuilderRole, fill: Fill): SlotRow => ({
  key: ++rowKey,
  role,
  roleTitle: ROLE_LABELS[role],
  titleEdited: false,
  requiredSkills: [],
  fill,
});

export function TeamForm({
  mode,
  lobbies,
  initial,
  myRole,
}: {
  mode: "create" | "edit";
  lobbies: Array<{ id: string; name: string; eventDate: string | null }>;
  initial: TeamFormInitial;
  myRole?: BuilderRole | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [type, setType] = useState<TeamType>(initial.type);
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [lobbyId, setLobbyId] = useState(initial.lobbyId ?? "");
  const [locationMode, setLocationMode] = useState<TeamLocation>(initial.locationMode);
  const [city, setCity] = useState(initial.city);
  const [college, setCollege] = useState(initial.college);
  const [deadline, setDeadline] = useState("");
  const [techStack, setTechStack] = useState<string[]>(initial.techStack);
  const [slots, setSlots] = useState<SlotRow[]>(() => [
    newRow(myRole ?? "FULL_STACK", "ME"),
    newRow(myRole === "FRONTEND" ? "BACKEND" : "FRONTEND", "OPEN"),
  ]);

  // datetime-local needs the viewer's local time; set after mount to avoid a hydration mismatch.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Keep server and browser time zones from causing hydration mismatches.
    if (initial.deadline) setDeadline(toLocalInput(initial.deadline));
  }, [initial.deadline]);

  function updateSlot(key: number, patch: Partial<SlotRow>) {
    setSlots((rows) =>
      rows.map((r) => {
        if (r.key !== key) {
          // Only one slot can be "Me"
          return patch.fill === "ME" && r.fill === "ME" ? { ...r, fill: "OPEN" } : r;
        }
        const next = { ...r, ...patch };
        if (patch.role && !r.titleEdited) next.roleTitle = ROLE_LABELS[patch.role];
        return next;
      }),
    );
  }

  function pickLobby(id: string) {
    setLobbyId(id);
    const lobby = lobbies.find((l) => l.id === id);
    if (lobby?.eventDate && !deadline) setDeadline(toLocalInput(lobby.eventDate));
  }

  function submit() {
    setError(null);
    const details = {
      type,
      name,
      description,
      lobbyId: lobbyId || null,
      locationMode,
      city: city.trim() || undefined,
      college: college.trim() || undefined,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      techStack,
    };
    startTransition(async () => {
      if (mode === "edit" && initial.id) {
        const res = await updateTeam({ id: initial.id, ...details });
        if (!res.ok) return setError(res.error);
        router.push(`/teams/${initial.id}`);
        router.refresh();
        return;
      }
      const res = await createTeam({
        ...details,
        slots: slots.map((s) => ({ role: s.role, roleTitle: s.roleTitle, requiredSkills: s.requiredSkills, fill: s.fill })),
      });
      if (!res.ok) return setError(res.error);
      trackEvent("team_created", {
        team_type: type,
        open_slots: res.data.openSlots,
        total_slots: slots.length,
        has_lobby: Boolean(lobbyId),
        location_mode: locationMode,
      });
      router.push(`/teams/${res.data.id}?created=1`);
    });
  }

  const openCount = slots.filter((s) => s.fill === "OPEN").length;

  return (
    <form
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {/* Type */}
      <fieldset>
        <legend className="label">What are you recruiting for?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TEAM_TYPE_OPTIONS.map((t) => (
            <label
              key={t}
              className={cn(
                "flex cursor-pointer flex-col rounded border bg-surface p-3",
                type === t ? "border-ink shadow-hard" : "border-line hover:border-ink/40",
              )}
            >
              <input type="radio" name="type" className="sr-only" checked={type === t} onChange={() => setType(t)} />
              <span className="font-display font-bold tracking-display">{TEAM_TYPE_LABELS[t]}</span>
              <span className="text-sm text-muted">
                {t === "HACKATHON" ? "A squad for a specific event, usually 24-48h." : "Ongoing build, 5-10 hrs/week or OSS."}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Basics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="name" className="label">
            Team / project name
          </label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">
            What you&apos;re building
          </label>
          <textarea
            id="description"
            rows={3}
            className="input resize-none"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={400}
            placeholder="Problem, what's already done, and what the new person will own."
            required
          />
          <p className="meta mt-1 text-right">{description.length}/400</p>
        </div>
        <div>
          <label htmlFor="lobby" className="label">
            Event lobby
          </label>
          <select id="lobby" className="input" value={lobbyId} onChange={(e) => pickLobby(e.target.value)}>
            <option value="">{type === "HACKATHON" ? "Custom / not listed" : "None"}</option>
            {lobbies.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="deadline" className="label">
            Deadline / event start <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <input
            id="deadline"
            type="datetime-local"
            className="input font-mono text-[13px]"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="location" className="label">
            Location requirement
          </label>
          <select
            id="location"
            className="input"
            value={locationMode}
            onChange={(e) => setLocationMode(e.target.value as TeamLocation)}
          >
            {TEAM_LOCATION_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {TEAM_LOCATION_LABELS[l]}
                {l === "SAME_COLLEGE" ? " required" : ""}
              </option>
            ))}
          </select>
        </div>
        {locationMode === "SAME_COLLEGE" ? (
          <div>
            <label htmlFor="college" className="label">
              College
            </label>
            <input id="college" className="input" value={college} onChange={(e) => setCollege(e.target.value)} required />
          </div>
        ) : (
          <div>
            <label htmlFor="city" className="label">
              City {locationMode === "ONLINE" ? <span className="normal-case tracking-normal">(optional)</span> : null}
            </label>
            <input
              id="city"
              className="input"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required={locationMode === "CITY"}
            />
          </div>
        )}
        <div className="sm:col-span-2">
          <label htmlFor="stack" className="label">
            Tech stack
          </label>
          <TagInput id="stack" value={techStack} onChange={setTechStack} placeholder="Next.js, FastAPI, Figma…" />
        </div>
      </div>

      {/* Slot builder */}
      {mode === "create" ? (
        <fieldset>
          <div className="mb-2 flex items-end justify-between">
            <legend className="label mb-0">Slots</legend>
            <span className="meta">
              <span className="text-signal">{openCount} open</span> / {slots.length}
            </span>
          </div>
          <div className="space-y-2">
            {slots.map((s) => (
              <div key={s.key} className="card grid gap-2 p-3 sm:grid-cols-[9rem_1fr_auto] sm:items-start">
                <select
                  aria-label="Role"
                  className="input h-9 py-0 text-[13px]"
                  value={s.role}
                  onChange={(e) => updateSlot(s.key, { role: e.target.value as BuilderRole })}
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <div className="space-y-2">
                  <input
                    aria-label="Slot title"
                    className="input h-9 font-mono text-[13px]"
                    value={s.roleTitle}
                    maxLength={40}
                    onChange={(e) => updateSlot(s.key, { roleTitle: e.target.value, titleEdited: true })}
                    placeholder="e.g. React / Next.js"
                  />
                  {s.fill === "OPEN" ? (
                    <TagInput
                      value={s.requiredSkills}
                      onChange={(v) => updateSlot(s.key, { requiredSkills: v })}
                      placeholder="Required skills (optional)"
                      max={6}
                    />
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded border border-line p-0.5" role="radiogroup" aria-label="Slot status">
                    {(["OPEN", "ME", "OFFLINE"] as Fill[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        role="radio"
                        aria-checked={s.fill === f}
                        onClick={() => updateSlot(s.key, { fill: f })}
                        className={cn(
                          "rounded-sm px-2 py-1 font-mono text-[11px] uppercase tracking-meta",
                          s.fill === f ? (f === "OPEN" ? "bg-signal text-white" : "bg-ink text-white") : "text-muted hover:text-ink",
                        )}
                        title={f === "OFFLINE" ? "Already filled by a teammate who isn't on SlotShip" : undefined}
                      >
                        {FILL_LABELS[f]}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn-ghost btn-sm px-1.5"
                    onClick={() => setSlots((rows) => rows.filter((r) => r.key !== s.key))}
                    disabled={slots.length <= 1}
                    aria-label="Remove slot"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn-secondary btn-sm mt-2"
            disabled={slots.length >= MAX_SLOTS}
            onClick={() => setSlots((rows) => [...rows, newRow("BACKEND", "OPEN")])}
          >
            <Plus size={13} /> Add slot
          </button>

          {/* Live card preview of the chips */}
          <div className="mt-4 rounded border border-dashed border-line p-3">
            <p className="meta mb-2">Card preview</p>
            <div className="flex flex-wrap gap-1.5">
              {slots.map((s) =>
                s.fill === "OPEN" ? (
                  <span
                    key={s.key}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-signal bg-signal px-2 py-1 font-mono text-[11px] uppercase tracking-meta text-white"
                  >
                    {s.roleTitle || "Untitled"} · Open <LockOpen size={12} />
                  </span>
                ) : (
                  <span
                    key={s.key}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-go/25 bg-go-tint px-2 py-1 font-mono text-[11px] uppercase tracking-meta text-go"
                  >
                    {s.roleTitle || "Untitled"} · Filled <Check size={12} />
                  </span>
                ),
              )}
            </div>
          </div>
        </fieldset>
      ) : null}

      <FormError message={error} />
      <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
        <button type="button" className="btn-ghost" onClick={() => router.back()}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={isPending}>
          {isPending ? "Saving…" : mode === "create" ? "Publish open slots" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
