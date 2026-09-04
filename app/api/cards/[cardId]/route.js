import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertCardOwnership, assertColumnOwnership, logActivity } from "@/server/boardAccess";
import { invalidateCache } from "@/lib/redis";
import { z } from "zod";

const updateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).optional().nullable(),
  dueDate: z.string().optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  columnId: z.string().optional(),
  position: z.number().optional(),
  assigneeId: z.string().nullable().optional(),
});

export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await assertCardOwnership(params.cardId, user.id);
  if (!existing) return NextResponse.json({ error: "Card not found" }, { status: 404 });

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const isOwner = user.id === existing.column.board.ownerId;
  if (!isOwner) {
    const keys = Object.keys(parsed.data);
    const restrictedKeys = ["title", "description", "dueDate", "priority", "assigneeId"];
    const hasRestrictedChanges = keys.some(key => {
      if (!restrictedKeys.includes(key)) return false;
      const val = parsed.data[key];
      if (val === undefined) return false;
      if (key === "dueDate") {
        const existingTime = existing.dueDate ? new Date(existing.dueDate).getTime() : null;
        const valTime = val ? new Date(val).getTime() : null;
        return existingTime !== valTime;
      }
      return val !== existing[key];
    });

    if (hasRestrictedChanges) {
      return NextResponse.json({ error: "Only the board owner can modify task details" }, { status: 403 });
    }
  }

  // If moving to a different column, verify the target column also belongs to the user
  if (parsed.data.columnId && parsed.data.columnId !== existing.columnId) {
    const targetColumn = await assertColumnOwnership(parsed.data.columnId, user.id);
    if (!targetColumn) {
      return NextResponse.json({ error: "Target column not found" }, { status: 404 });
    }
  }

  if (parsed.data.assigneeId) {
    const member = await prisma.board.findFirst({ where: { id: existing.column.boardId, OR: [{ ownerId: parsed.data.assigneeId }, { collaborators: { some: { userId: parsed.data.assigneeId } } }] } });
    if (!member) return NextResponse.json({ error: "Assignee must be a project member" }, { status: 400 });
  }

  const data = { ...parsed.data };
  if ("dueDate" in data) {
    data.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  }
  if ("assigneeId" in data) {
    data.assigneeId = data.assigneeId || null;
  }

  const card = await prisma.card.update({
    where: { id: params.cardId },
    data,
  });

  const moved = parsed.data.columnId && parsed.data.columnId !== existing.columnId;
  const targetColumn = moved ? await prisma.column.findUnique({ where: { id: parsed.data.columnId } }) : null;
  const action = moved && /done|complete|closed|resolved/i.test(targetColumn?.title ?? "") ? "CARD_COMPLETED" : moved ? "CARD_MOVED" : "CARD_UPDATED";
  const message = moved && /done|complete|closed|resolved/i.test(targetColumn?.title ?? "") ? `Completed task “${card.title}”` : moved ? `Moved task “${card.title}”` : `Updated task “${card.title}”`;

  await logActivity(
    existing.column.board.id,
    action,
    message,
    user.id,
    { cardId: card.id, title: card.title, assigneeId: card.assigneeId, moved }
  );

  await invalidateCache(`board:${existing.column.board.id}:snapshot`);

  return NextResponse.json({ card });
}

export async function DELETE(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await assertCardOwnership(params.cardId, user.id);
  if (!existing) return NextResponse.json({ error: "Card not found" }, { status: 404 });

  const isOwner = user.id === existing.column.board.ownerId;
  if (!isOwner) {
    return NextResponse.json({ error: "Only the board owner can delete tasks" }, { status: 403 });
  }

  await prisma.card.delete({ where: { id: params.cardId } });

  await logActivity(
    existing.column.board.id,
    "CARD_DELETED",
    `Deleted task “${existing.title}”`,
    user.id,
    { cardId: existing.id, title: existing.title }
  );

  await invalidateCache(`board:${existing.column.board.id}:snapshot`);

  return NextResponse.json({ success: true });
}

