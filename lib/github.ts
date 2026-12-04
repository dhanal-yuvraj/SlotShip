import { prisma } from "./prisma";
import { normalizeTags } from "./utils";
import { recalcShipScore } from "./ship-score";

type GithubRepo = {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
  pushed_at: string;
};

const TOP_N = 6;

/**
 * Pulls the user's top public repos (by stars, then recent activity) into their Projects showcase.
 * Uses the stored GitHub OAuth token when available (higher rate limit); public API otherwise.
 */
export async function syncTopRepos(userId: string, accessTokenOverride?: string | null) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { githubUsername: true, accounts: { where: { provider: "github" }, select: { access_token: true } } },
  });
  if (!user?.githubUsername) {
    throw new Error("Connect GitHub (sign in with GitHub) before syncing repos.");
  }
  const token = accessTokenOverride ?? user.accounts[0]?.access_token ?? null;

  const res = await fetch(
    `https://api.github.com/users/${encodeURIComponent(user.githubUsername)}/repos?per_page=100&sort=pushed&type=owner`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "SlotShip",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    },
  );
  if (res.status === 403 || res.status === 429) throw new Error("GitHub rate limit hit. Try again in a few minutes.");
  if (!res.ok) throw new Error(`GitHub returned ${res.status}.`);

  const repos = (await res.json()) as GithubRepo[];
  const top = repos
    .filter((r) => !r.fork && !r.archived)
    .sort((a, b) => b.stargazers_count - a.stargazers_count || Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
    .slice(0, TOP_N);

  for (const repo of top) {
    const liveUrl = repo.homepage && /^https?:\/\//.test(repo.homepage) ? repo.homepage : null;
    const techStack = normalizeTags([...(repo.language ? [repo.language] : []), ...(repo.topics ?? [])], 6);
    const description = (repo.description ?? "No description on GitHub yet.").slice(0, 140);
    await prisma.project.upsert({
      where: { userId_repoUrl: { userId, repoUrl: repo.html_url } },
      create: {
        userId,
        title: repo.name,
        description,
        techStack,
        liveUrl,
        repoUrl: repo.html_url,
        source: "GITHUB",
        stars: repo.stargazers_count,
        rolePlayed: "Author",
      },
      update: { description, techStack, liveUrl, stars: repo.stargazers_count },
    });
  }

  await recalcShipScore(userId);
  return { synced: top.length };
}
