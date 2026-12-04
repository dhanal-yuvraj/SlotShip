"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { formatTime, formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export type ChatMessage = {
  id: string;
  kind: "MESSAGE" | "SYSTEM";
  body: string;
  createdAt: string;
  user: { id: string; name: string | null; username: string; image: string | null } | null;
};

const POLL_MS = 4000;

/** Lightweight vibe-check room: polls for new messages, posts via the team messages API. */
export function ChatRoom({
  teamId,
  initialMessages,
  currentUserId,
  canPost,
}: {
  teamId: string;
  initialMessages: ChatMessage[];
  currentUserId: string;
  canPost: boolean;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastAt = useRef(initialMessages.at(-1)?.createdAt ?? null);

  const merge = useCallback((incoming: ChatMessage[]) => {
    if (!incoming.length) return;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const next = [...prev, ...incoming.filter((m) => !seen.has(m.id))];
      lastAt.current = next.at(-1)?.createdAt ?? lastAt.current;
      return next;
    });
  }, []);

  useEffect(() => {
    let stopped = false;
    async function poll() {
      if (document.visibilityState !== "visible") return;
      try {
        const qs = lastAt.current ? `?after=${encodeURIComponent(lastAt.current)}` : "";
        const res = await fetch(`/api/teams/${teamId}/messages${qs}`, { cache: "no-store" });
        if (!res.ok || stopped) return;
        const data = (await res.json()) as { messages: ChatMessage[] };
        merge(data.messages);
      } catch {
        /* offline — try again next tick */
      }
    }
    const t = setInterval(poll, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [teamId, merge]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/teams/${teamId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = (await res.json()) as { message?: ChatMessage; error?: string };
      if (!res.ok || !data.message) throw new Error(data.error ?? "Couldn't send.");
      merge([data.message]);
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="card flex h-[min(70vh,640px)] flex-col">
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">No messages yet. Say hi and split up the work.</p>
        ) : null}
        {messages.map((m, index) => {
          const day = formatDate(m.createdAt);
          const previousDay = index > 0 ? formatDate(messages[index - 1].createdAt) : null;
          const showDay = day !== previousDay;
          const mine = m.user?.id === currentUserId;
          return (
            <div key={m.id}>
              {showDay ? (
                <div className="my-3 flex items-center gap-3">
                  <span className="h-px flex-1 bg-line" />
                  <span className="meta">{day}</span>
                  <span className="h-px flex-1 bg-line" />
                </div>
              ) : null}
              {m.kind === "SYSTEM" ? (
                <p className="text-center font-mono text-[11px] text-muted">— {m.body} —</p>
              ) : (
                <div className={cn("flex gap-2", mine && "flex-row-reverse")}>
                  <Avatar name={m.user?.name} image={m.user?.image} size={26} />
                  <div className={cn("max-w-[80%]", mine && "text-right")}>
                    <p className="meta normal-case tracking-normal">
                      {mine ? "You" : (m.user?.name ?? "Former member")} · {formatTime(m.createdAt)}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 inline-block whitespace-pre-wrap break-words rounded border px-3 py-2 text-left text-sm",
                        mine ? "border-ink bg-ink text-white" : "border-line bg-canvas",
                      )}
                    >
                      {m.body}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <form
        className="border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {error ? <p className="mb-2 text-xs text-signal">{error}</p> : null}
        {canPost ? (
          <div className="flex items-end gap-2">
            <textarea
              rows={1}
              className="input max-h-32 min-h-[38px] flex-1 resize-y"
              placeholder="Message the team…"
              value={draft}
              maxLength={1000}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <button type="submit" className="btn-primary h-[38px] px-3" disabled={sending || !draft.trim()} aria-label="Send">
              <ArrowUp size={16} />
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-muted">Read-only view.</p>
        )}
      </form>
    </div>
  );
}
