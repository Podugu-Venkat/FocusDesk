import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/session";
import { boardSchema } from "@/lib/validations";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const boards = await prisma.board.findMany({
    where: {
      OR: [{ ownerId: user.id }, { collaborators: { some: { userId: user.id } } }],
    },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { columns: true } },
      collaborators: { select: { user: { select: { name: true } } } },
    },
  });

  return NextResponse.json({ boards });
}

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = boardSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const board = await prisma.board.create({
    data: {
      title: parsed.data.title,
      ownerId: user.id,
      columns: {
        create: [
          { title: "Todo", position: 0 },
          { title: "In Progress", position: 1 },
          { title: "Done", position: 2 },
        ],
      },
    },
    include: {
      columns: { orderBy: { position: "asc" }, include: { cards: true } },
    },
  });

  return NextResponse.json({ board }, { status: 201 });
}
