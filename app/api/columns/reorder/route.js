import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { assertBoardAccess, logActivity } from "@/server/boardAccess";
import { invalidateCache } from "@/lib/redis";
import { z } from "zod";

const reorderSchema = z.object({
  boardId: z.string().min(1),
  columns: z.array(z.object({ id: z.string(), position: z.number() })),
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
    parsed.data.columns.map((col) =>
      prisma.column.update({
        where: { id: col.id },
        data: { position: col.position },
      })
    )
  );

  await logActivity(parsed.data.boardId, "COLUMN_MOVED", "Columns were reordered", user.id);
  await invalidateCache(`board:${parsed.data.boardId}:snapshot`);

  return NextResponse.json({ success: true });
}

