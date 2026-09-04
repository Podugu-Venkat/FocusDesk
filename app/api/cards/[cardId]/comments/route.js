import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertCardOwnership, logActivity } from "@/server/boardAccess";
import { invalidateCache } from "@/lib/redis";
import { z } from "zod";

const commentSchema = z.object({ content: z.string().trim().min(1, "Write a comment first").max(1000) });

export async function POST(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const card = await assertCardOwnership(params.cardId, user.id);
  if (!card) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  const parsed = commentSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });

  const comment = await prisma.cardComment.create({
    data: { content: parsed.data.content, cardId: card.id, userId: user.id },
    include: { user: { select: { id: true, name: true } } },
  });

  await logActivity(
    card.column.boardId,
    "COMMENT_ADDED",
    `Commented on “${card.title}”`,
    user.id,
    { cardId: card.id, title: card.title, commentId: comment.id }
  );

  await invalidateCache(`board:${card.column.boardId}:snapshot`);

  return NextResponse.json({ comment }, { status: 201 });
}

