"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Github } from "lucide-react";
import { githubSignInAction, loginAction, signupAction } from "@/lib/actions/auth";
import { FormError } from "@/components/ui/EmptyState";

export function GithubButton({ callbackUrl, label }: { callbackUrl: string; label: string }) {
  return (
    <form action={githubSignInAction}>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <button type="submit" className="btn-secondary h-10 w-full">
        <Github size={16} /> {label}
      </button>
    </form>
  );
}

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const res = await loginAction({ email, password });
          if (!res.ok) return setError(res.error);
          router.push(callbackUrl);
          router.refresh();
        });
      }}
    >
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <FormError message={error} />
      <button type="submit" className="btn-primary h-10 w-full" disabled={isPending}>
        {isPending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href={`/signup?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="text-ink underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignupForm({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const res = await signupAction({ name, email, password });
          if (!res.ok) return setError(res.error);
          router.push(callbackUrl === "/" ? "/settings/profile?welcome=1" : callbackUrl);
          router.refresh();
        });
      }}
    >
      <div>
        <label htmlFor="name" className="label">
          Name
        </label>
        <input id="name" autoComplete="name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password <span className="normal-case tracking-normal">(8+ characters)</span>
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <FormError message={error} />
      <button type="submit" className="btn-primary h-10 w-full" disabled={isPending}>
        {isPending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-muted">
        Already have one?{" "}
        <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="text-ink underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </form>
  );
}
