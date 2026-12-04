export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function initials(name?: string | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

export function appUrl() {
  // On Vercel, fall back to the project's production domain (always HTTPS) when no URL is configured.
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  const configuredUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || (vercelHost ? `https://${vercelHost}` : undefined);
  if (!configuredUrl) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXT_PUBLIC_APP_URL must be configured in production.");
    }
    return "http://localhost:3000";
  }

  const url = new URL(configuredUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_APP_URL must use HTTP or HTTPS.");
  }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_APP_URL must use HTTPS in production.");
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error("NEXT_PUBLIC_APP_URL must be an origin without a path, query, or fragment.");
  }
  return configuredUrl.replace(/\/+$/, "");
}

export function absoluteUrl(path: string) {
  return `${appUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Returns a safe http(s) URL or null. Adds https:// when the scheme is missing. */
export function normalizeUrl(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function displayHost(url: string) {
  try {
    const u = new URL(url);
    return (u.host + u.pathname).replace(/\/$/, "").replace(/^www\./, "");
  } catch {
    return url;
  }
}

// ─── Tech stack tags ────────────────────────────────────────────────────────
// Prisma array filters are case-sensitive, so every tag is canonicalised on write and on filter.

const CANONICAL_TAGS: Record<string, string> = {
  react: "React",
  reactjs: "React",
  "react.js": "React",
  next: "Next.js",
  nextjs: "Next.js",
  "next.js": "Next.js",
  node: "Node.js",
  nodejs: "Node.js",
  "node.js": "Node.js",
  express: "Express",
  ts: "TypeScript",
  typescript: "TypeScript",
  js: "JavaScript",
  javascript: "JavaScript",
  python: "Python",
  fastapi: "FastAPI",
  django: "Django",
  flask: "Flask",
  postgres: "PostgreSQL",
  postgresql: "PostgreSQL",
  mongo: "MongoDB",
  mongodb: "MongoDB",
  mysql: "MySQL",
  redis: "Redis",
  prisma: "Prisma",
  graphql: "GraphQL",
  tailwind: "Tailwind",
  tailwindcss: "Tailwind",
  figma: "Figma",
  flutter: "Flutter",
  dart: "Dart",
  "react native": "React Native",
  "react-native": "React Native",
  kotlin: "Kotlin",
  swift: "Swift",
  java: "Java",
  spring: "Spring Boot",
  "spring boot": "Spring Boot",
  go: "Go",
  golang: "Go",
  rust: "Rust",
  "c++": "C++",
  cpp: "C++",
  vue: "Vue",
  svelte: "Svelte",
  "three.js": "Three.js",
  threejs: "Three.js",
  solidity: "Solidity",
  hardhat: "Hardhat",
  foundry: "Foundry",
  ethers: "ethers.js",
  "ethers.js": "ethers.js",
  docker: "Docker",
  kubernetes: "Kubernetes",
  aws: "AWS",
  gcp: "GCP",
  firebase: "Firebase",
  supabase: "Supabase",
  pytorch: "PyTorch",
  tensorflow: "TensorFlow",
  langchain: "LangChain",
  openai: "OpenAI",
  llm: "LLMs",
  llms: "LLMs",
  opencv: "OpenCV",
  "scikit-learn": "scikit-learn",
  sklearn: "scikit-learn",
  pandas: "pandas",
  html: "HTML",
  css: "CSS",
  "framer": "Framer",
  "after effects": "After Effects",
};

export function normalizeTag(raw: string): string | null {
  const cleaned = raw.trim().replace(/\s+/g, " ").slice(0, 24);
  if (!cleaned) return null;
  return CANONICAL_TAGS[cleaned.toLowerCase()] ?? cleaned;
}

export function normalizeTags(input: string | string[] | null | undefined, max = 12): string[] {
  const list = Array.isArray(input) ? input : (input ?? "").split(",");
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const tag = normalizeTag(item);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= max) break;
  }
  return out;
}
