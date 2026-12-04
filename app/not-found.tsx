import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-mono text-sm text-signal">404 · SLOT NOT FOUND</p>
      <h1 className="mt-2 text-3xl">This page doesn&apos;t exist, or it was taken down.</h1>
      <p className="mt-2 text-muted">Teams get archived and profiles go private. The board has what&apos;s live right now.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Link href="/" className="btn-primary">
          Open slots board
        </Link>
        <Link href="/builders" className="btn-secondary">
          Available builders
        </Link>
      </div>
    </div>
  );
}
