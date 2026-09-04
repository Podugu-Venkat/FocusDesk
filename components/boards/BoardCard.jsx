"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { MoreHorizontal, Pencil, Trash2, LayoutGrid } from "lucide-react";
import { useRenameBoard, useDeleteBoard } from "@/hooks/useBoards";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function BoardCard({ board }) {
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(board.title);

  const renameBoard = useRenameBoard();
  const deleteBoard = useDeleteBoard();

  const handleRename = (e) => {
    e.preventDefault();
    if (!title.trim() || title === board.title) {
      setRenaming(false);
      return;
    }
    renameBoard.mutate(
      { boardId: board.id, title: title.trim() },
      { onSuccess: () => setRenaming(false) }
    );
  };

  const handleDelete = () => {
    if (confirm(`Delete "${board.title}"? This cannot be undone.`)) {
      deleteBoard.mutate(board.id);
    }
  };

  return (
    <div className="group relative rounded-xl border border-slate-200 bg-white p-4 shadow-card transition-shadow hover:shadow-popover dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <LayoutGrid size={18} />
        </div>
        {session?.user?.id === board.ownerId && <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="rounded-lg p-1.5 text-slate-400 opacity-0 hover:bg-slate-100 hover:text-slate-600 group-hover:opacity-100 dark:hover:bg-slate-800"
          >
            <MoreHorizontal size={18} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-9 z-20 w-36 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-popover dark:border-slate-700 dark:bg-slate-800">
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
        </div>}
      </div>

      {renaming ? (
        <form onSubmit={handleRename} className="mt-4 flex gap-2">
          <Input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleRename}
          />
        </form>
      ) : (
        <Link href={`/board/${board.id}`} className="mt-4 block">
          <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100">
            {board.title}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {board._count?.columns ?? 0} columns
          </p>
        </Link>
      )}
    </div>
  );
}
