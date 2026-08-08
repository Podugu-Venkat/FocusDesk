import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertBoardAccess, assertBoardOwnership } from "@/server/boardAccess";
import { boardSchema } from "@/lib/validations";

export async function GET(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const board = await prisma.board.findFirst({
    where: {
      id: params.boardId,
      OR: [{ ownerId: user.id }, { collaborators: { some: { userId: user.id } } }],
    },
    include: {
      columns: {
        orderBy: { position: "asc" },
        include: {
          cards: {
            orderBy: { position: "asc" },
            include: {
              assignee: { select: { id: true, name: true, email: true } },
              comments: { orderBy: { createdAt: "asc" }, include: { user: { select: { id: true, name: true } } } },
            },
          },
        },
      },
      activity: {
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { actor: { select: { id: true, name: true, email: true } } },
      },
      owner: { select: { id: true, name: true, email: true } },
      collaborators: { include: { user: { select: { id: true, name: true, email: true } } } },
    },
  });

  if (!board) return NextResponse.json({ error: "Board not found" }, { status: 404 });

  return NextResponse.json({ board });
}

export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await assertBoardOwnership(params.boardId, user.id);
  if (!owned) return NextResponse.json({ error: "Board not found" }, { status: 404 });

  const body = await request.json();
  const parsed = boardSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const board = await prisma.board.update({
    where: { id: params.boardId },
    data: { title: parsed.data.title },
  });

  return NextResponse.json({ board });
}

export async function DELETE(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await assertBoardOwnership(params.boardId, user.id);
  if (!owned) return NextResponse.json({ error: "Board not found" }, { status: 404 });

  await prisma.board.delete({ where: { id: params.boardId } });

  return NextResponse.json({ success: true });
}
