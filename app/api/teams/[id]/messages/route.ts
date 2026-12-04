import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { canAccessTeamRoom, getTeamMembership } from "@/lib/team-helpers";

export const dynamic = "force-dynamic";

const messageSelect = {
  id: true,
  kind: true,
  body: true,
  createdAt: true,
  user: { select: { id: true, name: true, username: true, image: true } },
} as const;

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!(await canAccessTeamRoom(id, user))) return NextResponse.json({ error: "Not a team member." }, { status: 403 });

  const after = req.nextUrl.searchParams.get("after");
  const afterDate = after ? new Date(after) : null;
  const messages = await prisma.teamMessage.findMany({
    where: { teamId: id, ...(afterDate && !Number.isNaN(afterDate.getTime()) ? { createdAt: { gt: afterDate } } : {}) },
    select: messageSelect,
    orderBy: { createdAt: "asc" },
    take: 200,
  });
  return NextResponse.json({ messages });
}

const postSchema = z.object({ body: z.string().trim().min(1).max(1000) });

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (user.status !== "ACTIVE") return NextResponse.json({ error: "Your account is suspended." }, { status: 403 });
  if (!(await getTeamMembership(id, user.id))) return NextResponse.json({ error: "Not a team member." }, { status: 403 });

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Message must be 1-1000 characters." }, { status: 400 });

  const message = await prisma.teamMessage.create({
    data: { teamId: id, userId: user.id, body: parsed.data.body },
    select: messageSelect,
  });
  return NextResponse.json({ message }, { status: 201 });
}
