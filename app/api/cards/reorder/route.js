import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertBoardAccess, logActivity } from "@/server/boardAccess";
import { z } from "zod";

// Accepts the full set of cards that changed position and/or column after a drag operation.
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

  await prisma.$transaction(
    parsed.data.cards.map((card) =>
      prisma.card.update({
        where: { id: card.id },
        data: { columnId: card.columnId, position: card.position },
      })
    )
  );

  await logActivity(parsed.data.boardId, "CARD_MOVED", "Cards were reordered");

  return NextResponse.json({ success: true });
}
