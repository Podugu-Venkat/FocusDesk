import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertBoardAccess, assertBoardOwnership, logActivity } from "@/server/boardAccess";
import { boardSchema } from "@/lib/validations";
import { getCached, setCached, invalidateCache } from "@/lib/redis";

export async function GET(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cacheKey = `board:${params.boardId}:snapshot`;

  // 1. Cache-Aside Pattern: Try reading hot snapshot from Redis first
  const cachedBoard = await getCached(cacheKey);
  if (cachedBoard) {
    return NextResponse.json({ board: cachedBoard, source: "cache" });
  }

  // 2. Cache Miss: Query database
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

  // 3. Populate Redis Cache (TTL: 60s)
  await setCached(cacheKey, board, 60);

  return NextResponse.json({ board, source: "db" });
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

  await logActivity(params.boardId, "BOARD_RENAMED", `Renamed board to “${board.title}”`, user.id);
  await invalidateCache(`board:${params.boardId}:snapshot`);

  return NextResponse.json({ board });
}

export async function DELETE(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await assertBoardOwnership(params.boardId, user.id);
  if (!owned) return NextResponse.json({ error: "Board not found" }, { status: 404 });

  await prisma.board.delete({ where: { id: params.boardId } });

  await invalidateCache(`board:${params.boardId}:snapshot`);

  return NextResponse.json({ success: true });
}

