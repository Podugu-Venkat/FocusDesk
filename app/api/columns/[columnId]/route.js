import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertColumnOwnership, logActivity } from "@/server/boardAccess";
import { z } from "zod";

const renameSchema = z.object({ title: z.string().min(1).max(40) });

export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await assertColumnOwnership(params.columnId, user.id);
  if (!owned) return NextResponse.json({ error: "Column not found" }, { status: 404 });

  const isOwner = user.id === owned.board.ownerId;
  if (!isOwner) return NextResponse.json({ error: "Only the board owner can manage columns" }, { status: 403 });

  const body = await request.json();
  const parsed = renameSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const column = await prisma.column.update({
    where: { id: params.columnId },
    data: { title: parsed.data.title },
  });

  return NextResponse.json({ column });
}

export async function DELETE(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await assertColumnOwnership(params.columnId, user.id);
  if (!owned) return NextResponse.json({ error: "Column not found" }, { status: 404 });

  const isOwner = user.id === owned.board.ownerId;
  if (!isOwner) return NextResponse.json({ error: "Only the board owner can manage columns" }, { status: 403 });

  await prisma.column.delete({ where: { id: params.columnId } });

  await logActivity(owned.boardId, "COLUMN_DELETED", `Column "${owned.title}" was deleted`);

  return NextResponse.json({ success: true });
}
