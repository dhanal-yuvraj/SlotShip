import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, Github, Globe, Linkedin, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getViewerContext } from "@/lib/queries";
import { COMMITMENT_LABELS, LOCATION_LABELS, ROLE_LABELS, VOUCH_LABELS, VOUCH_OPTIONS } from "@/lib/constants";
import { effectiveAvailability } from "@/lib/availability";
import { displayHost } from "@/lib/utils";
import { formatDate } from "@/lib/time";
import { Avatar } from "@/components/ui/Avatar";
import { Countdown } from "@/components/ui/Countdown";
import { AvailabilityPill, TeamStatusPill, VerifiedMark } from "@/components/ui/Pills";
import { InviteButton, InviteProvider } from "@/components/builders/InviteProvider";

type Props = { params: Promise<{ username: string }> };

async function loadProfile(username: string) {
  return prisma.user.findUnique({
    where: { username },
    omit: { passwordHash: true, email: true },
    include: {
      projects: { orderBy: [{ stars: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }] },
      memberships: {
        orderBy: { joinedAt: "desc" },
        include: {
          team: {
            select: { id: true, name: true, status: true, type: true, leaderId: true, lobby: { select: { name: true } } },
          },
        },
      },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const user = await prisma.user.findUnique({
    where: { username },
    select: { name: true, headline: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") return { title: "Builder not found" };
  return { title: user.name ?? username, description: user.headline ?? undefined };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const [profile, viewerUser] = await Promise.all([loadProfile(username), getCurrentUser()]);
  if (!profile) notFound();
  const isSelf = viewerUser?.id === profile.id;
  const isAdmin = viewerUser?.role === "ADMIN";
  if (profile.status !== "ACTIVE" && !isSelf && !isAdmin) notFound();

  const [viewer, vouchGroups] = await Promise.all([
    getViewerContext(viewerUser),
    prisma.peerVouch.groupBy({ by: ["badgeType"], where: { toUserId: profile.id }, _count: { _all: true } }),
  ]);
  const vouchCount = Object.fromEntries(vouchGroups.map((g) => [g.badgeType, g._count._all]));
  const totalVouches = vouchGroups.reduce((n, g) => n + g._count._all, 0);
  const completedTeams = profile.memberships.filter((m) => m.team.status === "COMPLETED").length;
  const shippedProjects = profile.projects.filter((p) => p.liveUrl).length;
  const eff = effectiveAvailability(profile.availabilityStatus, profile.availabilityExpiresAt);
  const roles = [profile.primaryRole, ...profile.secondaryRoles].filter((r): r is NonNullable<typeof r> => Boolean(r));
  const visibleTeams = profile.memberships.filter((m) => m.team.status !== "ARCHIVED" || isSelf);

  return (
    <InviteProvider viewer={viewer}>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {profile.status !== "ACTIVE" ? (
          <p className="mb-6 rounded border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-warn">
            This account is {profile.status.toLowerCase()} and hidden from other builders.
          </p>
        ) : null}

        {/* Header */}
        <header className="grid grid-cols-1 gap-6 border-b border-line pb-8 md:grid-cols-[1fr_17rem]">
          <div className="flex gap-4">
            <Avatar name={profile.name} image={profile.image} size={80} />
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-3xl">
                <span className="truncate">{profile.name ?? profile.username}</span>
                {profile.isVerified ? <VerifiedMark size={20} /> : null}
              </h1>
              <p className="meta normal-case tracking-normal">@{profile.username}</p>
              {profile.headline ? <p className="mt-2 text-[15px]">{profile.headline}</p> : null}
              <p className="mt-1 text-sm text-muted">{[profile.college, profile.city].filter(Boolean).join(" · ")}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {roles.map((r, i) => (
                  <span key={r} className={i === 0 ? "pill border-ink bg-ink text-white" : "pill border-line text-ink"}>
                    {ROLE_LABELS[r]}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {profile.githubUrl ? (
                  <a href={profile.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    <Github size={14} /> {profile.githubUsername}
                  </a>
                ) : null}
                {profile.portfolioUrl ? (
                  <a href={profile.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    <Globe size={14} /> {displayHost(profile.portfolioUrl)}
                  </a>
                ) : null}
                {profile.linkedinUrl ? (
                  <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    <Linkedin size={14} /> LinkedIn
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          {/* Availability block */}
          <div className="card space-y-3 p-4">
            <AvailabilityPill status={profile.availabilityStatus} expiresAt={profile.availabilityExpiresAt} />
            {eff === "AVAILABLE_NOW" || eff === "OPEN_TO_OFFERS" ? (
              <dl className="space-y-1.5 font-mono text-[12px]">
                <div className="flex justify-between gap-2">
                  <dt className="meta">Mode</dt>
                  <dd className="text-right">{profile.commitmentMode ? COMMITMENT_LABELS[profile.commitmentMode] : "—"}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="meta">Where</dt>
                  <dd>
                    {LOCATION_LABELS[profile.locationPreference]}
                    {profile.locationPreference !== "ONLINE" && profile.city ? ` · ${profile.city}` : ""}
                  </dd>
                </div>
                {profile.availabilityExpiresAt ? (
                  <div className="flex justify-between gap-2">
                    <dt className="meta">Listed for</dt>
                    <dd>
                      <Countdown target={profile.availabilityExpiresAt} suffix="" />
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="text-sm text-muted">Not looking for a team right now.</p>
            )}
            {isSelf ? (
              <Link href="/settings/profile#availability" className="btn-secondary btn-sm w-full">
                Update availability
              </Link>
            ) : (
              <InviteButton
                builder={{ id: profile.id, name: profile.name ?? profile.username, primaryRole: profile.primaryRole }}
                className="w-full"
              />
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-10 pt-8 md:grid-cols-[1fr_17rem]">
          <div className="space-y-10">
            {profile.bio ? (
              <section>
                <h2 className="section-title mb-2">About</h2>
                <p className="max-w-2xl whitespace-pre-line text-[15px]">{profile.bio}</p>
              </section>
            ) : null}

            <section>
              <h2 className="section-title mb-3">Projects</h2>
              {profile.projects.length ? (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {profile.projects.map((p) => (
                    <li key={p.id} className="card-interactive flex flex-col p-4">
                      <p className="font-display font-bold tracking-display">{p.title}</p>
                      <p className="text-sm text-muted">{p.description}</p>
                      <p className="meta mt-2 flex flex-wrap gap-x-2">
                        {p.rolePlayed ? <span>{p.rolePlayed}</span> : null}
                        {p.stars ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Star size={10} /> {p.stars}
                          </span>
                        ) : null}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {p.techStack.map((t) => (
                          <span key={t} className="tag">
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="mt-auto flex flex-wrap gap-3 pt-3 font-mono text-[11px]">
                        {p.liveUrl ? (
                          <a href={p.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                            <ExternalLink size={11} /> {displayHost(p.liveUrl)}
                          </a>
                        ) : null}
                        {p.repoUrl ? (
                          <a href={p.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                            <Github size={11} /> repo
                          </a>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No projects added yet.</p>
              )}
            </section>

            <section>
              <h2 className="section-title mb-3">Teams</h2>
              {visibleTeams.length ? (
                <ul className="card divide-y divide-line">
                  {visibleTeams.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <Link href={`/teams/${m.team.id}`} className="font-medium hover:underline">
                          {m.team.name}
                        </Link>
                        <p className="meta truncate">
                          {m.team.leaderId === profile.id ? "Lead · " : ""}
                          {m.roleTitle}
                          {m.team.lobby ? ` · ${m.team.lobby.name}` : ""}
                        </p>
                      </div>
                      <TeamStatusPill status={m.team.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No teams yet.</p>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section className="card p-4">
              <p className="meta">Ship score</p>
              <p className="font-mono text-4xl tabular-nums">{profile.shipScore}</p>
              <dl className="mt-3 space-y-1 border-t border-line pt-3 font-mono text-[12px]">
                <div className="flex justify-between">
                  <dt className="text-muted">Completed teams</dt>
                  <dd>{completedTeams}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Live projects</dt>
                  <dd>{shippedProjects}</dd>
                </div>
              </dl>
            </section>

            <section className="card p-4">
              <div className="flex items-baseline justify-between">
                <p className="meta">Peer vouches</p>
                <span className="font-mono text-xs text-muted">{totalVouches}</span>
              </div>
              <ul className="mt-3 space-y-1.5">
                {VOUCH_OPTIONS.map((b) => {
                  const n = vouchCount[b] ?? 0;
                  return (
                    <li key={b} className="flex items-center justify-between gap-2">
                      <span className={n ? "pill border-ink bg-ink text-white" : "pill border-line text-muted"}>{VOUCH_LABELS[b]}</span>
                      <span className="font-mono text-xs tabular-nums">{n ? `×${n}` : "—"}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs text-muted">Only teammates on completed teams can vouch.</p>
            </section>

            {profile.skills.length ? (
              <section>
                <p className="meta mb-2">Stack</p>
                <div className="flex flex-wrap gap-1">
                  {profile.skills.map((s) => (
                    <span key={s} className="tag">
                      {s}
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            <p className="meta">Joined {formatDate(profile.createdAt)}</p>
          </aside>
        </div>
      </div>
    </InviteProvider>
  );
}
