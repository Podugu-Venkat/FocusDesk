import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertBoardOwnership, logActivity } from "@/server/boardAccess";
import { columnSchema } from "@/lib/validations";

export async function POST(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await assertBoardOwnership(params.boardId, user.id);
  if (!owned) return NextResponse.json({ error: "Board not found" }, { status: 404 });

  const body = await request.json();
  const parsed = columnSchema.safeParse({ ...body, boardId: params.boardId });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const lastColumn = await prisma.column.findFirst({
    where: { boardId: params.boardId },
    orderBy: { position: "desc" },
  });

  const column = await prisma.column.create({
    data: {
      title: parsed.data.title,
      boardId: params.boardId,
      position: lastColumn ? lastColumn.position + 1 : 0,
    },
    include: { cards: true },
  });

  await logActivity(params.boardId, "COLUMN_CREATED", `Column "${column.title}" was created`);

  return NextResponse.json({ column }, { status: 201 });
}
