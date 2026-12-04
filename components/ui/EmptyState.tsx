import Link from "next/link";
import type { ReactNode } from "react";

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: ReactNode;
  action?: { href: string; label: string };
}) {
  return (
    <div className="rounded-md border border-dashed border-line bg-surface px-6 py-10 text-center">
      <p className="font-display text-lg font-bold tracking-display">{title}</p>
      {body ? <p className="mx-auto mt-1 max-w-md text-sm text-muted">{body}</p> : null}
      {action ? (
        <Link href={action.href} className="btn-secondary mt-4">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded border border-signal/40 bg-signal-tint px-3 py-2 text-sm text-signal-dark">
      {message}
    </p>
  );
}

export function FormSuccess({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="rounded border border-go/30 bg-go-tint px-3 py-2 text-sm text-go">
      {message}
    </p>
  );
}
