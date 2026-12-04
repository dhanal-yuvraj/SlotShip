import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canAccessTeamRoom } from "@/lib/team-helpers";
import { ChatRoom, type ChatMessage } from "@/components/chat/ChatRoom";
import { TaskList } from "@/components/chat/TaskList";
import { Avatar } from "@/components/ui/Avatar";
import { TeamStatusPill } from "@/components/ui/Pills";

export const metadata: Metadata = { title: "Team room" };
export const dynamic = "force-dynamic";

export default async function TeamChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/teams/${id}/chat`);
  if (!(await canAccessTeamRoom(id, user))) redirect(`/teams/${id}`);

  const team = await prisma.team.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      status: true,
      members: {
        orderBy: { joinedAt: "asc" },
        select: { userId: true, roleTitle: true, user: { select: { name: true, username: true, image: true } } },
      },
      tasks: { orderBy: [{ isDone: "asc" }, { createdAt: "asc" }], select: { id: true, title: true, isDone: true } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 150,
        select: {
          id: true,
          kind: true,
          body: true,
          createdAt: true,
          user: { select: { id: true, name: true, username: true, image: true } },
        },
      },
    },
  });
  if (!team) notFound();

  const isMember = team.members.some((m) => m.userId === user.id);
  const canPost = isMember && user.status === "ACTIVE";
  const messages: ChatMessage[] = team.messages.reverse().map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href={`/teams/${team.id}`} className="meta inline-flex items-center gap-1 hover:text-ink">
        <ArrowLeft size={12} /> Team page
      </Link>
      <div className="mb-5 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">{team.name}</h1>
        <TeamStatusPill status={team.status} />
        {!isMember ? <span className="pill border-warn text-warn">Admin view</span> : null}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
        <ChatRoom teamId={team.id} initialMessages={messages} currentUserId={user.id} canPost={canPost} />
        <div className="space-y-6">
          <TaskList teamId={team.id} tasks={team.tasks} canEdit={canPost} />
          <section className="card p-4">
            <h2 className="section-title mb-3">Team</h2>
            <ul className="space-y-2">
              {team.members.map((m) => (
                <li key={m.userId}>
                  <Link href={`/u/${m.user.username}`} className="flex items-center gap-2 text-sm hover:underline">
                    <Avatar name={m.user.name} image={m.user.image} size={24} />
                    <span className="flex-1 truncate">{m.user.name ?? m.user.username}</span>
                    <span className="meta">{m.roleTitle}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
