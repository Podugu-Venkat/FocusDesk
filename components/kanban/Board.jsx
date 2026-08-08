"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import Column from "./Column";
import Card from "./Card";
import CreateColumnForm from "./CreateColumnForm";
import CardModal from "./CardModal";
import { useSession } from "next-auth/react";
import { useReorderColumns } from "@/hooks/useColumns";
import { useReorderCards } from "@/hooks/useCards";

function findColumnByCardId(columns, cardId) {
  return columns.find((col) => col.cards.some((c) => c.id === cardId));
}

export default function Board({ boardId, board, search, priorityFilter }) {
  const { data: session } = useSession();
  const [columns, setColumns] = useState(board.columns);
  const isOwner = session?.user?.id === board?.ownerId;
  const [activeCard, setActiveCard] = useState(null);
  const [activeColumn, setActiveColumn] = useState(null);
  const [modalState, setModalState] = useState({ open: false, columnId: null, card: null });

  const reorderColumns = useReorderColumns(boardId);
  const reorderCards = useReorderCards(boardId);

  // Keep local drag state in sync whenever fresh data arrives from the server,
  // e.g. after a mutation invalidates the query.
  useEffect(() => {
    setColumns(board.columns);
  }, [board.columns]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const filterFn = useMemo(() => {
    const hasSearch = search.trim().length > 0;
    const hasPriority = priorityFilter !== "ALL";
    if (!hasSearch && !hasPriority) return null;
    return (card) => {
      const matchesSearch = !hasSearch || card.title.toLowerCase().includes(search.trim().toLowerCase());
      const matchesPriority = !hasPriority || card.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    };
  }, [search, priorityFilter]);

  const columnIds = columns.map((c) => c.id);

  function handleDragStart(event) {
    const { active } = event;
    if (active.data.current?.type === "card") {
      setActiveCard(active.data.current.card);
    } else if (active.data.current?.type === "column") {
      setActiveColumn(active.data.current.column);
    }
  }

  function handleDragOver(event) {
    const { active, over } = event;
    if (!over) return;
    if (active.data.current?.type !== "card") return;

    const activeId = active.id;
    const overId = over.id;
    if (activeId === overId) return;

    setColumns((prev) => {
      const sourceColumn = findColumnByCardId(prev, activeId);
      if (!sourceColumn) return prev;

      const isOverCard = over.data.current?.type === "card";
      const targetColumn = isOverCard
        ? findColumnByCardId(prev, overId)
        : prev.find((c) => c.id === overId);

      if (!targetColumn) return prev;
      if (sourceColumn.id === targetColumn.id && !isOverCard) return prev;

      const sourceIndex = sourceColumn.cards.findIndex((c) => c.id === activeId);
      const movingCard = sourceColumn.cards[sourceIndex];
      if (!movingCard) return prev;

      // Moving within the same column is handled by handleDragEnd via arrayMove.
      if (sourceColumn.id === targetColumn.id) return prev;

      const targetIndex = isOverCard
        ? targetColumn.cards.findIndex((c) => c.id === overId)
        : targetColumn.cards.length;

      const newSourceCards = sourceColumn.cards.filter((c) => c.id !== activeId);
      const newTargetCards = [...targetColumn.cards];
      newTargetCards.splice(targetIndex, 0, { ...movingCard, columnId: targetColumn.id });

      return prev.map((col) => {
        if (col.id === sourceColumn.id) return { ...col, cards: newSourceCards };
        if (col.id === targetColumn.id) return { ...col, cards: newTargetCards };
        return col;
      });
    });
  }

  function handleDragEnd(event) {
    const { active, over } = event;
    setActiveCard(null);
    setActiveColumn(null);
    if (!over) return;

    if (active.data.current?.type === "column") {
      const oldIndex = columns.findIndex((c) => c.id === active.id);
      const newIndex = columns.findIndex((c) => c.id === over.id);
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

      const reordered = arrayMove(columns, oldIndex, newIndex).map((col, index) => ({
        ...col,
        position: index,
      }));
      setColumns(reordered);
      reorderColumns.mutate(reordered.map((col) => ({ id: col.id, position: col.position })));
      return;
    }

    if (active.data.current?.type === "card") {
      const activeId = active.id;
      const overId = over.id;

      setColumns((prev) => {
        const sourceColumn = findColumnByCardId(prev, activeId);
        if (!sourceColumn) return prev;

        const isOverCard = over.data.current?.type === "card";
        const targetColumn = isOverCard
          ? findColumnByCardId(prev, overId)
          : prev.find((c) => c.id === overId);
        if (!targetColumn) return prev;

        let updated = prev;
        if (sourceColumn.id === targetColumn.id) {
          const oldIndex = sourceColumn.cards.findIndex((c) => c.id === activeId);
          const newIndex = isOverCard
            ? sourceColumn.cards.findIndex((c) => c.id === overId)
            : sourceColumn.cards.length - 1;
          if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
            updated = prev;
          } else {
            const reorderedCards = arrayMove(sourceColumn.cards, oldIndex, newIndex);
            updated = prev.map((col) =>
              col.id === sourceColumn.id ? { ...col, cards: reorderedCards } : col
            );
          }
        }

        // Persist final positions for every card in the affected column(s)
        const affectedColumnIds = new Set([sourceColumn.id, targetColumn.id]);
        const payload = [];
        updated
          .filter((col) => affectedColumnIds.has(col.id))
          .forEach((col) => {
            col.cards.forEach((card, index) => {
              payload.push({ id: card.id, columnId: col.id, position: index });
            });
          });

        reorderCards.mutate(payload);
        return updated;
      });
    }
  }

  return (
    <div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex items-start gap-4 overflow-x-auto pb-4">
          <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
            {columns.map((column) => (
              <Column
                key={column.id}
                boardId={boardId}
                column={column}
                filterFn={filterFn}
                onAddCard={(columnId) => setModalState({ open: true, columnId, card: null })}
                onEditCard={(card) =>
                  setModalState({ open: true, columnId: card.columnId, card })
                }
                isOwner={isOwner}
              />
            ))}
          </SortableContext>

          {isOwner && <CreateColumnForm boardId={boardId} />}
        </div>

        <DragOverlay>
          {activeCard && <Card card={activeCard} onClick={() => {}} />}
          {activeColumn && (
            <div className="w-72 rounded-xl border border-brand-300 bg-slate-100/90 p-3 shadow-popover dark:bg-slate-900/90">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {activeColumn.title}
              </p>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <CardModal
        open={modalState.open}
        onClose={() => setModalState({ open: false, columnId: null, card: null })}
        boardId={boardId}
        board={board}
        columnId={modalState.columnId}
        card={modalState.card}
      />
    </div>
  );
}
