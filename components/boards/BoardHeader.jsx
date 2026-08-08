"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowLeft, Pencil, Check } from "lucide-react";
import { useRenameBoard } from "@/hooks/useBoards";
import Collaborators from "@/components/boards/Collaborators";

export default function BoardHeader({ board }) {
  const { data: session } = useSession();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(board.title);
  const renameBoard = useRenameBoard();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || title === board.title) {
      setEditing(false);
      return;
    }
    renameBoard.mutate(
      { boardId: board.id, title: title.trim() },
      { onSuccess: () => setEditing(false) }
    );
  };

  return (
    <div className="mb-4 flex items-center gap-3">
      <Link
        href="/dashboard"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        <ArrowLeft size={18} />
      </Link>

      {editing && session?.user?.id === board.ownerId ? (
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-lg font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <button
            type="submit"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
          >
            <Check size={18} />
          </button>
        </form>
      ) : (
        <button onClick={() => session?.user?.id === board.ownerId && setEditing(true)} className="group flex items-center gap-2" title={session?.user?.id === board.ownerId ? "Rename board" : undefined}>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {board.title}
          </h1>
          {session?.user?.id === board.ownerId && <Pencil
            size={14}
            className="text-slate-300 opacity-0 group-hover:opacity-100 dark:text-slate-600"
          />}
        </button>
      )}
      <Collaborators board={board} />
    </div>
  );
}
