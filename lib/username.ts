import { prisma } from "./prisma";

export const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,22}[a-z0-9])$/;
const RESERVED = new Set(["admin", "settings", "api", "login", "signup", "teams", "builders", "lobbies", "inbox", "u"]);

export function sanitizeUsername(raw: string) {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return base.length >= 3 ? base : `${base || "builder"}-${Math.floor(100 + Math.random() * 900)}`;
}

export function isReservedUsername(username: string) {
  return RESERVED.has(username);
}

export async function generateUniqueUsername(raw: string) {
  const base = sanitizeUsername(raw);
  let candidate = isReservedUsername(base) ? `${base}-builder` : base;
  for (let attempt = 0; attempt < 8; attempt++) {
    const taken = await prisma.user.findUnique({ where: { username: candidate }, select: { id: true } });
    if (!taken) return candidate;
    candidate = `${base.slice(0, 19)}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return `${base.slice(0, 15)}-${Date.now().toString(36)}`;
}
