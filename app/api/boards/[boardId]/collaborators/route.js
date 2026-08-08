import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertBoardOwnership } from "@/server/boardAccess";
import { z } from "zod";

const collaboratorSchema = z.object({ email: z.string().email("Enter a valid email address") });

export async function POST(request, { params }) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const board = await assertBoardOwnership(params.boardId, currentUser.id);
  if (!board) return NextResponse.json({ error: "Only the board owner can invite collaborators" }, { status: 403 });

  const parsed = collaboratorSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    select: { id: true, name: true, email: true },
  });
  if (!user) return NextResponse.json({ error: "No account exists with that email yet" }, { status: 404 });
  if (user.id === currentUser.id) return NextResponse.json({ error: "You already own this board" }, { status: 400 });

  const collaborator = await prisma.boardCollaborator.upsert({
    where: { boardId_userId: { boardId: params.boardId, userId: user.id } },
    update: {},
    create: { boardId: params.boardId, userId: user.id },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  return NextResponse.json({ collaborator });
}

export async function DELETE(request, { params }) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const board = await assertBoardOwnership(params.boardId, currentUser.id);
  if (!board) return NextResponse.json({ error: "Only the board owner can manage collaborators" }, { status: 403 });

  const userId = new URL(request.url).searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "Collaborator is required" }, { status: 400 });

  await prisma.boardCollaborator.deleteMany({ where: { boardId: params.boardId, userId } });
  return NextResponse.json({ success: true });
}
