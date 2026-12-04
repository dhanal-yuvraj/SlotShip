"use server";

import { AuthError } from "next-auth";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { SIGNUP_COOKIE, githubEnabled, signIn, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateUniqueUsername } from "@/lib/username";
import { fail, ok, zodMessage, type ActionResult } from "@/lib/action-result";

function safeCallback(url: string | undefined | null) {
  return url && url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
});

export async function loginAction(input: { email: string; password: string }): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  try {
    await signIn("credentials", { ...parsed.data, redirect: false });
    return ok();
  } catch (err) {
    if (err instanceof AuthError) return fail("Wrong email or password, or this account is banned.");
    throw err;
  }
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters.").max(72),
});

export async function signupAction(input: { name: string; email: string; password: string }): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return fail("An account with this email already exists. Sign in instead.");

  await prisma.user.create({
    data: {
      name,
      email,
      username: await generateUniqueUsername(email.split("@")[0] ?? name),
      passwordHash: await bcrypt.hash(password, 12),
    },
  });

  (await cookies()).set(SIGNUP_COOKIE, "credentials", { path: "/", maxAge: 300, sameSite: "lax" });

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) return fail("Account created, but sign-in failed. Try signing in.");
    throw err;
  }
  return ok();
}

export async function githubSignInAction(formData: FormData) {
  if (!githubEnabled) return;
  await signIn("github", { redirectTo: safeCallback(formData.get("callbackUrl")?.toString()) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
