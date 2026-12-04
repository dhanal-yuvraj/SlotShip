import { randomBytes } from "node:crypto";
import NextAuth, { type NextAuthConfig } from "next-auth";
import type { Adapter, AdapterUser } from "next-auth/adapters";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateUniqueUsername } from "@/lib/username";
import { syncTopRepos } from "@/lib/github";

export const SIGNUP_COOKIE = "ss_signup";

export const githubEnabled = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

function resolveSecret() {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("[auth] NEXTAUTH_SECRET or AUTH_SECRET must be configured in production.");
  }
  // Dev only: a random per-process secret so the app boots without config. Sessions reset on restart.
  const g = globalThis as unknown as { __slotshipDevSecret?: string };
  if (!g.__slotshipDevSecret) {
    g.__slotshipDevSecret = randomBytes(32).toString("hex");
    console.warn("[auth] NEXTAUTH_SECRET is blank — using a temporary dev secret.");
  }
  return g.__slotshipDevSecret;
}

if (process.env.NODE_ENV === "production") {
  const authUrl = process.env.NEXTAUTH_URL || process.env.AUTH_URL;
  if (!authUrl) throw new Error("[auth] NEXTAUTH_URL or AUTH_URL must be configured in production.");
  if (new URL(authUrl).protocol !== "https:") throw new Error("[auth] The production authentication URL must use HTTPS.");
}

const baseAdapter = PrismaAdapter(prisma);

const adapter: Adapter = {
  ...baseAdapter,
  // Every user needs a unique handle for /u/[username]; GitHub logins can collide with existing handles.
  async createUser(user: AdapterUser) {
    const username = await generateUniqueUsername(user.username ?? user.email?.split("@")[0] ?? user.name ?? "builder");
    // The Prisma adapter drops `id` and lets Postgres assign one.
    return baseAdapter.createUser!({ ...user, username });
  },
};

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const providers: NextAuthConfig["providers"] = [];

if (githubEnabled) {
  providers.push(
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      profile(profile) {
        return {
          id: String(profile.id),
          name: profile.name ?? profile.login,
          email: profile.email,
          image: profile.avatar_url,
          username: profile.login,
          githubUsername: profile.login,
          githubUrl: profile.html_url,
          bio: profile.bio ?? null,
          city: profile.location ?? null,
        };
      },
    }),
  );
}

providers.push(
  Credentials({
    name: "Email",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(raw) {
      const parsed = credentialsSchema.safeParse(raw);
      if (!parsed.success) return null;
      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email },
        select: { id: true, name: true, email: true, image: true, status: true, passwordHash: true },
      });
      if (!user?.passwordHash || user.status === "BANNED") return null;
      const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!valid) return null;
      return { id: user.id, name: user.name, email: user.email, image: user.image };
    },
  }),
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter,
  providers,
  secret: resolveSecret(),
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ user }) {
      // Banned accounts cannot sign in with any provider.
      if (user.email) {
        const existing = await prisma.user.findUnique({ where: { email: user.email }, select: { status: true } });
        if (existing?.status === "BANNED") return false;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    async session({ session, token }) {
      if (typeof token.uid === "string") session.user.id = token.uid;
      return session;
    },
  },
  events: {
    async createUser() {
      // Read once by <SignupTracker/> on the client to fire the `user_signup` funnel event.
      try {
        (await cookies()).set(SIGNUP_COOKIE, "github", { path: "/", maxAge: 300, sameSite: "lax" });
      } catch {
        /* cookies() is unavailable outside a request — tracking is best-effort */
      }
    },
    async signIn({ user, account, isNewUser }) {
      if (account?.provider !== "github" || !user.id) return;
      if (isNewUser) {
        await syncTopRepos(user.id, account.access_token).catch((err: unknown) => {
          console.warn("[auth] initial GitHub repo sync failed:", err instanceof Error ? err.message : err);
        });
      }
    },
  },
});
