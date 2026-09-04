import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertColumnOwnership, logActivity } from "@/server/boardAccess";
import { cardSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rateLimit";
import { invalidateCache } from "@/lib/redis";
import { calculatePositionBetween } from "@/lib/lexorank";

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Rate limit card creation
  const rateLimit = await checkRateLimit(`card_create:${user.id}`, { limit: 40, windowSeconds: 60 });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many card creations. Please slow down." },
      { status: 429, headers: { "Retry-After": String(rateLimit.resetIn) } }
    );
  }

  const body = await request.json();
  const parsed = cardSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const column = await assertColumnOwnership(parsed.data.columnId, user.id);
  if (!column) return NextResponse.json({ error: "Column not found" }, { status: 404 });

  const isOwner = user.id === column.board.ownerId;
  if (!isOwner) {
    return NextResponse.json({ error: "Only the board owner can create tasks" }, { status: 403 });
  }

  if (parsed.data.assigneeId) {
    const member = await prisma.board.findFirst({
      where: {
        id: column.boardId,
        OR: [{ ownerId: parsed.data.assigneeId }, { collaborators: { some: { userId: parsed.data.assigneeId } } }],
      },
    });
    if (!member) return NextResponse.json({ error: "Assignee must be a project member" }, { status: 400 });
  }

  const lastCard = await prisma.card.findFirst({
    where: { columnId: parsed.data.columnId },
    orderBy: { position: "desc" },
  });

  const newPosition = calculatePositionBetween(lastCard?.position ?? null, null);

  const card = await prisma.card.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description || null,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
      priority: parsed.data.priority,
      columnId: parsed.data.columnId,
      position: Math.round(newPosition),
      assigneeId: parsed.data.assigneeId || null,
    },
  });

  // Emits domain event to Kafka
  await logActivity(
    column.boardId,
    "CARD_CREATED",
    `Created task “${card.title}”`,
    user.id,
    { cardId: card.id, title: card.title, assigneeId: card.assigneeId }
  );

  // Invalidate Redis cache
  await invalidateCache(`board:${column.boardId}:snapshot`);

  return NextResponse.json({ card }, { status: 201 });
}

