"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { BuilderRole } from "@/generated/prisma/client";
import { updateProfile } from "@/lib/actions/profile";
import { ROLE_LABELS, ROLE_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { TagInput } from "@/components/ui/TagInput";
import { FormError, FormSuccess } from "@/components/ui/EmptyState";

export type ProfileInitial = {
  name: string;
  username: string;
  headline: string;
  bio: string;
  college: string;
  city: string;
  primaryRole: BuilderRole | null;
  secondaryRoles: BuilderRole[];
  skills: string[];
  githubUsername: string;
  portfolioUrl: string;
  linkedinUrl: string;
  githubLinked: boolean;
};

export function ProfileForm({ initial }: { initial: ProfileInitial }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const set = <K extends keyof ProfileInitial>(key: K, value: ProfileInitial[K]) => setV((prev) => ({ ...prev, [key]: value }));

  function toggleSecondary(role: BuilderRole) {
    setV((prev) => {
      const has = prev.secondaryRoles.includes(role);
      if (has) return { ...prev, secondaryRoles: prev.secondaryRoles.filter((r) => r !== role) };
      if (prev.secondaryRoles.length >= 3) return prev;
      return { ...prev, secondaryRoles: [...prev.secondaryRoles, role] };
    });
  }

  function save() {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await updateProfile({
        name: v.name,
        username: v.username,
        headline: v.headline,
        bio: v.bio,
        college: v.college,
        city: v.city,
        primaryRole: v.primaryRole,
        secondaryRoles: v.secondaryRoles,
        skills: v.skills,
        githubUsername: v.githubUsername,
        portfolioUrl: v.portfolioUrl,
        linkedinUrl: v.linkedinUrl,
      });
      if (!res.ok) return setError(res.error);
      setSuccess("Profile saved.");
      router.refresh();
    });
  }

  const field = (key: keyof ProfileInitial, label: string, props: Record<string, unknown> = {}) => (
    <div>
      <label htmlFor={`pf-${key}`} className="label">
        {label}
      </label>
      <input
        id={`pf-${key}`}
        className="input"
        value={v[key] as string}
        onChange={(e) => set(key, e.target.value as never)}
        {...props}
      />
    </div>
  );

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {field("name", "Name", { required: true, maxLength: 60 })}
        <div>
          <label htmlFor="pf-username" className="label">
            Username
          </label>
          <div className="flex items-center rounded border border-line bg-surface focus-within:border-ink">
            <span className="pl-3 font-mono text-xs text-muted">/u/</span>
            <input
              id="pf-username"
              className="w-full bg-transparent px-1 py-2 font-mono text-sm outline-none"
              value={v.username}
              onChange={(e) => set("username", e.target.value.toLowerCase())}
              maxLength={24}
              required
            />
          </div>
        </div>
        <div className="sm:col-span-2">{field("headline", "Headline", { maxLength: 90, placeholder: "Backend · ships Go APIs that survive demo day" })}</div>
        <div className="sm:col-span-2">
          <label htmlFor="pf-bio" className="label">
            Bio
          </label>
          <textarea
            id="pf-bio"
            rows={3}
            className="input resize-none"
            value={v.bio}
            maxLength={400}
            onChange={(e) => set("bio", e.target.value)}
          />
        </div>
        {field("college", "College / company", { maxLength: 80 })}
        {field("city", "City", { maxLength: 48 })}
      </div>

      <div>
        <label htmlFor="pf-primary" className="label">
          Primary role
        </label>
        <select
          id="pf-primary"
          className="input sm:max-w-xs"
          value={v.primaryRole ?? ""}
          onChange={(e) => set("primaryRole", (e.target.value || null) as BuilderRole | null)}
        >
          <option value="">Choose your main role</option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="label">Secondary roles (up to 3)</legend>
        <div className="flex flex-wrap gap-1.5">
          {ROLE_OPTIONS.filter((r) => r !== v.primaryRole).map((r) => {
            const on = v.secondaryRoles.includes(r);
            return (
              <button
                key={r}
                type="button"
                aria-pressed={on}
                onClick={() => toggleSecondary(r)}
                className={cn("pill cursor-pointer", on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink")}
              >
                {ROLE_LABELS[r]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="pf-skills" className="label">
          Tech stack
        </label>
        <TagInput id="pf-skills" value={v.skills} onChange={(t) => set("skills", t)} max={20} placeholder="React, FastAPI, Figma…" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="pf-github" className="label">
            GitHub username
          </label>
          <input
            id="pf-github"
            className="input font-mono text-sm"
            value={v.githubUsername}
            onChange={(e) => set("githubUsername", e.target.value)}
            disabled={initial.githubLinked}
            title={initial.githubLinked ? "Linked via GitHub sign-in" : undefined}
          />
        </div>
        {field("portfolioUrl", "Portfolio URL", { placeholder: "yoursite.dev" })}
        {field("linkedinUrl", "LinkedIn URL", { placeholder: "linkedin.com/in/…" })}
      </div>

      <FormError message={error} />
      <FormSuccess message={success} />
      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={isPending}>
          {isPending ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
