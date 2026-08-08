"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { MoreHorizontal, Pencil, Trash2, Plus, GripVertical } from "lucide-react";
import Card from "./Card";
import { useRenameColumn, useDeleteColumn } from "@/hooks/useColumns";
import { cn } from "@/lib/utils";

export default function Column({ boardId, column, onAddCard, onEditCard, filterFn, isOwner }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(column.title);

  const renameColumn = useRenameColumn(boardId);
  const deleteColumn = useDeleteColumn(boardId);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: { type: "column", column },
    disabled: !isOwner,
  });

  const { setNodeRef: setDroppableRef } = useDroppable({
    id: column.id,
    data: { type: "column", column },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleRename = (e) => {
    e.preventDefault();
    if (!title.trim() || title === column.title) {
      setRenaming(false);
      return;
    }
    renameColumn.mutate(
      { columnId: column.id, title: title.trim() },
      { onSuccess: () => setRenaming(false) }
    );
  };

  const handleDelete = () => {
    if (confirm(`Delete "${column.title}" and all its cards?`)) {
      deleteColumn.mutate(column.id);
    }
  };

  const cardIds = column.cards.map((c) => c.id);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex h-fit max-h-full w-72 flex-shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/60",
        isDragging && "opacity-40"
      )}
    >
      <div className="flex items-center justify-between gap-2 p-3 pb-2">
        {isOwner && (
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab touch-none rounded p-0.5 text-slate-400 hover:text-slate-600 active:cursor-grabbing dark:hover:text-slate-300"
            aria-label="Drag column"
          >
            <GripVertical size={16} />
          </button>
        )}

        {renaming ? (
          <form onSubmit={handleRename} className="flex-1">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleRename}
              className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm font-semibold dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </form>
        ) : (
          <h3 className="flex-1 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
            {column.title}
            <span className="ml-2 text-xs font-normal text-slate-400 dark:text-slate-500">
              {filterFn ? `${column.cards.filter(filterFn).length}/${column.cards.length}` : column.cards.length}
            </span>
          </h3>
        )}

        {isOwner && (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            >
              <MoreHorizontal size={16} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-8 z-20 w-36 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-popover dark:border-slate-700 dark:bg-slate-800">
                  <button
                    onClick={() => {
                      setRenaming(true);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Pencil size={14} /> Rename
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div
        ref={setDroppableRef}
        className="flex min-h-[40px] flex-col gap-2 overflow-y-auto px-3 pb-2"
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {column.cards.map((card) => (
            <div key={card.id} className={filterFn && !filterFn(card) ? "hidden" : ""}>
              <Card card={card} onClick={() => onEditCard(card)} />
            </div>
          ))}
        </SortableContext>
      </div>

      {isOwner && (
        <button
          onClick={() => onAddCard(column.id)}
          className="mx-3 mb-3 mt-1 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-slate-500 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <Plus size={15} />
          Add a card
        </button>
      )}
    </div>
  );
}
