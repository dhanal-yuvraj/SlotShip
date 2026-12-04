import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { githubEnabled } from "@/auth";
import { getCurrentUser } from "@/lib/session";
import type { SearchParams } from "@/lib/queries";
import { GithubButton, SignupForm } from "@/components/auth/AuthForms";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = { title: "Create account" };

function safe(url: unknown) {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const callbackUrl = safe(sp.callbackUrl);
  if (await getCurrentUser()) redirect(callbackUrl);

  return (
    <AuthShell
      title="Join SlotShip"
      subtitle={
        githubEnabled
          ? "GitHub is fastest: we pull in your avatar, bio and top public repos automatically."
          : "Create an account with your email."
      }
    >
      {githubEnabled ? (
        <>
          <GithubButton callbackUrl={callbackUrl === "/" ? "/settings/profile?welcome=1" : callbackUrl} label="Sign up with GitHub" />
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="meta">or email</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      ) : null}
      <SignupForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
