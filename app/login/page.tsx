import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { githubEnabled } from "@/auth";
import { getCurrentUser } from "@/lib/session";
import type { SearchParams } from "@/lib/queries";
import { GithubButton, LoginForm } from "@/components/auth/AuthForms";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "That email already has a password account. Sign in with email and password instead.",
  AccessDenied: "This account can't sign in. If you think that's a mistake, contact the SlotShip team.",
  Configuration: "Sign-in is misconfigured on the server. Check NEXTAUTH_SECRET and OAuth keys.",
  CredentialsSignin: "Wrong email or password.",
};

function safe(url: unknown) {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const callbackUrl = safe(sp.callbackUrl);
  if (await getCurrentUser()) redirect(callbackUrl);
  const error = typeof sp.error === "string" ? (ERRORS[sp.error] ?? "Sign-in failed. Try again.") : null;

  return (
    <AuthShell title="Sign in" subtitle="Apply to open slots, invite builders, and track everything in your inbox.">
      {error ? <p className="mb-4 rounded border border-signal/40 bg-signal-tint px-3 py-2 text-sm text-signal-dark">{error}</p> : null}
      {githubEnabled ? (
        <>
          <GithubButton callbackUrl={callbackUrl} label="Continue with GitHub" />
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="meta">or email</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      ) : null}
      <LoginForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
