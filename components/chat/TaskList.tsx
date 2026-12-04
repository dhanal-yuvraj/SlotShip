"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { addTask, deleteTask, toggleTask } from "@/lib/actions/team-room";
import { cn } from "@/lib/utils";

type Task = { id: string; title: string; isDone: boolean };

export function TaskList({ teamId, tasks, canEdit }: { teamId: string; tasks: Task[]; canEdit: boolean }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();

  const done = tasks.filter((t) => optimistic[t.id] ?? t.isDone).length;

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setError(res.error ?? "Something went wrong.");
        setOptimistic({});
      } else after?.();
      router.refresh();
    });
  }

  return (
    <section className="card p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="section-title">Checklist</h2>
        <span className="font-mono text-xs tabular-nums text-muted">
          {done}/{tasks.length}
        </span>
      </div>
      {tasks.length ? (
        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-sm bg-canvas">
          <div className="h-full bg-go transition-[width]" style={{ width: `${(done / tasks.length) * 100}%` }} />
        </div>
      ) : null}
      <ul className="space-y-1">
        {tasks.map((t) => {
          const checked = optimistic[t.id] ?? t.isDone;
          return (
            <li key={t.id} className="group flex items-start gap-2 rounded px-1 py-1 hover:bg-canvas">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 shrink-0 accent-ink"
                checked={checked}
                disabled={!canEdit}
                onChange={() => {
                  setOptimistic((o) => ({ ...o, [t.id]: !checked }));
                  run(() => toggleTask(t.id));
                }}
                aria-label={t.title}
              />
              <span className={cn("flex-1 text-sm", checked && "text-muted line-through")}>{t.title}</span>
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => run(() => deleteTask(t.id))}
                  className="text-muted opacity-0 hover:text-signal focus:opacity-100 group-hover:opacity-100"
                  aria-label={`Delete ${t.title}`}
                >
                  <X size={14} />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {tasks.length === 0 ? <p className="text-sm text-muted">Nothing here yet.</p> : null}
      {canEdit ? (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            run(() => addTask({ teamId, title }), () => setTitle(""));
          }}
        >
          <input
            className="input h-9 text-sm"
            placeholder="Add a task"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button type="submit" className="btn-secondary h-9 px-2.5" disabled={isPending} aria-label="Add task">
            <Plus size={15} />
          </button>
        </form>
      ) : null}
      {error ? <p className="mt-2 text-xs text-signal">{error}</p> : null}
    </section>
  );
}
