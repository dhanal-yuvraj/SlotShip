"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-mono text-sm text-signal">ERROR{error.digest ? ` · ${error.digest}` : ""}</p>
      <h1 className="mt-2 text-3xl">Something broke on our side.</h1>
      <p className="mt-2 text-muted">
        If you&apos;re running locally, check that Postgres is up and <code className="font-mono">DATABASE_URL</code> is set.
      </p>
      <button type="button" onClick={reset} className="btn-primary mt-6">
        Try again
      </button>
    </div>
  );
}
