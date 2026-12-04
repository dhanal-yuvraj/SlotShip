import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "./prisma";

/** The signed-in user, freshly loaded from Postgres (role/status changes apply immediately). */
export const getCurrentUser = cache(async () => {
  let userId: string | undefined;
  try {
    const session = await auth();
    userId = session?.user?.id;
  } catch {
    return null;
  }
  if (!userId) return null;
  // Never carry the password hash past this point.
  const user = await prisma.user.findUnique({ where: { id: userId }, omit: { passwordHash: true } });
  if (!user || user.status === "BANNED") return null;
  return user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(returnTo = "/") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);
  return user;
}

/** Server-side RBAC gate for every /admin route. Non-admins are sent home. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN" || user.status !== "ACTIVE") redirect("/");
  return user;
}

type Gate = { user: CurrentUser; error?: undefined } | { user?: undefined; error: string };

/** For server actions: the user must be signed in and ACTIVE (suspended users are read-only). */
export async function gateActiveUser(): Promise<Gate> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in first." };
  if (user.status !== "ACTIVE") return { error: "Your account is suspended. Contact support to restore access." };
  return { user };
}

export async function gateAdmin(): Promise<Gate> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN" || user.status !== "ACTIVE") return { error: "Admins only." };
  return { user };
}
