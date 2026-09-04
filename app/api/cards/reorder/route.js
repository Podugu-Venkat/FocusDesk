import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertBoardAccess, logActivity } from "@/server/boardAccess";
import { checkRateLimit } from "@/lib/rateLimit";
import { invalidateCache } from "@/lib/redis";
import { z } from "zod";

// Accepts the set of cards that changed position and/or column after a drag operation.
const reorderSchema = z.object({
  boardId: z.string().min(1),
  cards: z.array(
    z.object({
      id: z.string(),
      columnId: z.string(),
      position: z.number(),
    })
  ),
});

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // 1. Sliding-window Rate Limiter (Protection against rapid reorder spam)
  const rateLimit = await checkRateLimit(`reorder:${user.id}`, { limit: 60, windowSeconds: 60 });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many reorder requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(rateLimit.resetIn) } }
    );
  }

  const body = await request.json();
  const parsed = reorderSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const owned = await assertBoardAccess(parsed.data.boardId, user.id);
  if (!owned) return NextResponse.json({ error: "Board not found" }, { status: 404 });

  // 2. Persist updated card positions in database transaction
  await prisma.$transaction(
    parsed.data.cards.map((card) =>
      prisma.card.update({
        where: { id: card.id },
        data: { columnId: card.columnId, position: card.position },
      })
    )
  );

  // 3. Emit Kafka Event for decoupled activity logging & notifications
  await logActivity(
    parsed.data.boardId,
    "CARD_MOVED",
    "Cards were reordered",
    user.id,
    { cardCount: parsed.data.cards.length }
  );

  // 4. Invalidate Redis Board Cache
  await invalidateCache(`board:${parsed.data.boardId}:snapshot`);

  return NextResponse.json({ success: true });
}

