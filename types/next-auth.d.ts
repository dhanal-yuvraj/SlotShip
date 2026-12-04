import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }

  // Extra fields returned by the GitHub `profile()` callback; the Prisma adapter
  // writes them straight onto the new User row.
  interface User {
    username?: string;
    githubUsername?: string | null;
    githubUrl?: string | null;
    bio?: string | null;
    city?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
  }
}
