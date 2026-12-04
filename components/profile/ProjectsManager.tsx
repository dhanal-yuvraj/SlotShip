"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ExternalLink, Github, Pencil, Plus, RefreshCw, Star, Trash2 } from "lucide-react";
import { deleteProject, syncGithubRepos, upsertProject } from "@/lib/actions/profile";
import { trackEvent } from "@/lib/analytics";
import { displayHost } from "@/lib/utils";
import { TagInput } from "@/components/ui/TagInput";
import { FormError, FormSuccess } from "@/components/ui/EmptyState";

export type ProjectItem = {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  liveUrl: string | null;
  repoUrl: string | null;
  rolePlayed: string | null;
  source: "MANUAL" | "GITHUB";
  stars: number | null;
};

type Draft = { id?: string; title: string; description: string; techStack: string[]; liveUrl: string; repoUrl: string; rolePlayed: string };
const EMPTY: Draft = { title: "", description: "", techStack: [], liveUrl: "", repoUrl: "", rolePlayed: "" };

export function ProjectsManager({ projects, githubUsername }: { projects: ProjectItem[]; githubUsername: string | null }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function save() {
    if (!draft) return;
    setError(null);
    startTransition(async () => {
      const res = await upsertProject(draft);
      if (!res.ok) return setError(res.error);
      setDraft(null);
      router.refresh();
    });
  }

  function remove(id: string) {
    if (!confirm("Delete this project?")) return;
    startTransition(async () => {
      const res = await deleteProject(id);
      if (!res.ok) setError(res.error);
      router.refresh();
    });
  }

  function sync() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await syncGithubRepos();
      if (!res.ok) return setError(res.error);
      trackEvent("github_repos_synced", { repos: res.data.synced });
      setNotice(res.data.synced ? `Synced ${res.data.synced} top repos from GitHub.` : "No public repos found to sync.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary btn-sm" onClick={() => setDraft({ ...EMPTY })} disabled={isPending}>
          <Plus size={13} /> Add project
        </button>
        {githubUsername ? (
          <button type="button" className="btn-secondary btn-sm" onClick={sync} disabled={isPending}>
            {isPending ? <RefreshCw size={13} className="animate-spin" /> : <Github size={13} />} Sync Top Repos
          </button>
        ) : (
          <span className="meta self-center normal-case tracking-normal">Add your GitHub username above to sync repos.</span>
        )}
      </div>

      <FormError message={error} />
      <FormSuccess message={notice} />

      {draft ? (
        <form
          className="card space-y-3 border-ink p-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="pj-title">
                Title
              </label>
              <input id="pj-title" className="input" value={draft.title} maxLength={60} required onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="pj-role">
                Role played
              </label>
              <input
                id="pj-role"
                className="input"
                value={draft.rolePlayed}
                maxLength={40}
                placeholder="Frontend, solo dev, ML lead…"
                onChange={(e) => setDraft({ ...draft, rolePlayed: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="pj-desc">
                One-line description
              </label>
              <input
                id="pj-desc"
                className="input"
                value={draft.description}
                maxLength={140}
                required
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="pj-live">
                Live URL
              </label>
              <input id="pj-live" className="input font-mono text-[13px]" value={draft.liveUrl} onChange={(e) => setDraft({ ...draft, liveUrl: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="pj-repo">
                GitHub repo URL
              </label>
              <input id="pj-repo" className="input font-mono text-[13px]" value={draft.repoUrl} onChange={(e) => setDraft({ ...draft, repoUrl: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Tech stack</label>
              <TagInput value={draft.techStack} onChange={(t) => setDraft({ ...draft, techStack: t })} max={8} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost btn-sm" onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary btn-sm" disabled={isPending}>
              {draft.id ? "Save project" : "Add project"}
            </button>
          </div>
        </form>
      ) : null}

      {projects.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {projects.map((p) => (
            <li key={p.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display font-bold tracking-display">{p.title}</p>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    className="btn-ghost btn-sm px-1.5"
                    aria-label={`Edit ${p.title}`}
                    onClick={() =>
                      setDraft({
                        id: p.id,
                        title: p.title,
                        description: p.description,
                        techStack: p.techStack,
                        liveUrl: p.liveUrl ?? "",
                        repoUrl: p.repoUrl ?? "",
                        rolePlayed: p.rolePlayed ?? "",
                      })
                    }
                  >
                    <Pencil size={13} />
                  </button>
                  <button type="button" className="btn-ghost btn-sm px-1.5" aria-label={`Delete ${p.title}`} onClick={() => remove(p.id)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <p className="text-sm text-muted">{p.description}</p>
              <p className="meta mt-2 flex flex-wrap gap-x-2">
                {p.rolePlayed ? <span>{p.rolePlayed}</span> : null}
                {p.source === "GITHUB" ? <span>Synced from GitHub</span> : null}
                {p.stars ? (
                  <span className="inline-flex items-center gap-0.5">
                    <Star size={10} /> {p.stars}
                  </span>
                ) : null}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {p.techStack.map((t) => (
                  <span key={t} className="tag">
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-auto flex flex-wrap gap-3 pt-3 font-mono text-[11px]">
                {p.liveUrl ? (
                  <a href={p.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    <ExternalLink size={11} /> {displayHost(p.liveUrl)}
                  </a>
                ) : null}
                {p.repoUrl ? (
                  <a href={p.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    <Github size={11} /> repo
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : !draft ? (
        <p className="rounded border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
          No projects yet. Teams decide faster when they can see something you shipped.
        </p>
      ) : null}
    </div>
  );
}
