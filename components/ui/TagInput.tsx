"use client";

import { useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { normalizeTag } from "@/lib/utils";

/** Comma / Enter separated tag field. Tags are canonicalised (e.g. "nextjs" → "Next.js"). */
export function TagInput({
  id,
  value,
  onChange,
  placeholder = "Type and press Enter",
  max = 12,
}: {
  id?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  function commit(raw: string) {
    const parts = raw.split(",").map((p) => normalizeTag(p)).filter((t): t is string => Boolean(t));
    if (!parts.length) return;
    const next = [...value];
    for (const tag of parts) {
      if (next.length >= max) break;
      if (!next.some((t) => t.toLowerCase() === tag.toLowerCase())) next.push(tag);
    }
    onChange(next);
    setDraft("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit(draft);
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="flex min-h-[38px] flex-wrap items-center gap-1.5 rounded border border-line bg-surface px-2 py-1.5 focus-within:border-ink">
      {value.map((tag) => (
        <span key={tag} className="tag gap-1">
          {tag}
          <button
            type="button"
            onClick={() => onChange(value.filter((t) => t !== tag))}
            className="text-muted hover:text-signal"
            aria-label={`Remove ${tag}`}
          >
            <X size={11} />
          </button>
        </span>
      ))}
      {value.length < max ? (
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => draft && commit(draft)}
          placeholder={value.length ? "" : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted/70"
        />
      ) : null}
    </div>
  );
}
