import { prisma } from "@/lib/prisma";
import { emitBoardEvent } from "@/lib/kafka";

/**
 * Confirms the given board belongs to the given user.
 * Returns the board if allowed, otherwise null.
 */
export async function assertBoardOwnership(boardId, userId) {
  const board = await prisma.board.findFirst({
    where: { id: boardId, ownerId: userId },
  });
  return board;
}

/** Returns a board when the user is its owner or an invited collaborator. */
export async function assertBoardAccess(boardId, userId) {
  return prisma.board.findFirst({
    where: {
      id: boardId,
      OR: [{ ownerId: userId }, { collaborators: { some: { userId } } }],
    },
  });
}

/**
 * Resolves a column to its parent board and confirms ownership.
 */
export async function assertColumnOwnership(columnId, userId) {
  const column = await prisma.column.findUnique({
    where: { id: columnId },
    include: { board: true },
  });
  if (!column) return null;
  const access = await assertBoardAccess(column.boardId, userId);
  if (!access) return null;
  return column;
}

/**
 * Resolves a card to its parent board (via column) and confirms ownership.
 */
export async function assertCardOwnership(cardId, userId) {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: { column: { include: { board: true } } },
  });
  if (!card) return null;
  const access = await assertBoardAccess(card.column.boardId, userId);
  if (!access) return null;
  return card;
}

/**
 * Emits activity to Kafka event stream and ensures persistence.
 */
export async function logActivity(boardId, action, message, actorId = null, payload = {}) {
  // 1. Emit domain event to Kafka for decoupled worker processing
  emitBoardEvent({ boardId, action, message, actorId, payload }).catch(() => {});

  // 2. Direct persistence fallback (ensures audit history works even when offline)
  try {
    await prisma.activityLog.create({
      data: { boardId, action, message, actorId },
    });
  } catch (err) {
    // Activity logging should never break the main request
    console.error("Failed to log activity:", err);
  }
}

