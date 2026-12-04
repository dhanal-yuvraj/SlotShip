import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import type { SearchParams } from "@/lib/queries";
import { FormSuccess } from "@/components/ui/EmptyState";
import { AvailabilityForm } from "@/components/profile/AvailabilityForm";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { ProjectsManager } from "@/components/profile/ProjectsManager";

export const metadata: Metadata = { title: "Profile & availability" };
export const dynamic = "force-dynamic";

function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 grid gap-4 border-t border-line py-8 md:grid-cols-[14rem_1fr]">
      <div>
        <h2 className="section-title">{title}</h2>
        <p className="mt-1 text-sm text-muted">{intro}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export default async function SettingsProfilePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireUser("/settings/profile");
  const sp = await searchParams;
  const [projects, githubAccount] = await Promise.all([
    prisma.project.findMany({ where: { userId: user.id }, orderBy: [{ stars: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }] }),
    prisma.account.findFirst({ where: { userId: user.id, provider: "github" }, select: { id: true } }),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-6">
        <div>
          <p className="meta">Settings</p>
          <h1 className="text-3xl">Profile & availability</h1>
        </div>
        <Link href={`/u/${user.username}`} className="btn-secondary btn-sm">
          View public profile
        </Link>
      </div>

      {sp.welcome === "1" ? (
        <div className="mb-6">
          <FormSuccess message="Welcome to SlotShip. Pick your role and set availability so teams can find you." />
        </div>
      ) : null}
      {user.status === "SUSPENDED" ? (
        <p className="mb-6 rounded border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-warn">
          Your account is suspended. Your profile is hidden and edits are disabled.
        </p>
      ) : null}

      <Section
        id="availability"
        title="Live availability"
        intro="Shows you in the Available Builders directory. Expires after 14 days unless you refresh, so the list stays honest."
      >
        <AvailabilityForm
          initial={{
            status: user.availabilityStatus,
            commitmentMode: user.commitmentMode,
            locationPreference: user.locationPreference,
            expiresAt: user.availabilityExpiresAt?.toISOString() ?? null,
            city: user.city,
          }}
        />
      </Section>

      <Section id="profile" title="Profile" intro="What team leads see before they invite you.">
        <ProfileForm
          initial={{
            name: user.name ?? "",
            username: user.username,
            headline: user.headline ?? "",
            bio: user.bio ?? "",
            college: user.college ?? "",
            city: user.city ?? "",
            primaryRole: user.primaryRole,
            secondaryRoles: user.secondaryRoles,
            skills: user.skills,
            githubUsername: user.githubUsername ?? "",
            portfolioUrl: user.portfolioUrl ?? "",
            linkedinUrl: user.linkedinUrl ?? "",
            githubLinked: Boolean(githubAccount),
          }}
        />
      </Section>

      <Section
        id="projects"
        title="Projects showcase"
        intro="Pin one of these as proof of work when you apply to a slot. Projects with a live URL count toward your Ship Score."
      >
        <ProjectsManager
          githubUsername={user.githubUsername}
          projects={projects.map((p) => ({
            id: p.id,
            title: p.title,
            description: p.description,
            techStack: p.techStack,
            liveUrl: p.liveUrl,
            repoUrl: p.repoUrl,
            rolePlayed: p.rolePlayed,
            source: p.source,
            stars: p.stars,
          }))}
        />
      </Section>
    </div>
  );
}
