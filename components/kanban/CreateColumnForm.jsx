"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { useCreateColumn } from "@/hooks/useColumns";

export default function CreateColumnForm({ boardId }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const createColumn = useCreateColumn(boardId);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    createColumn.mutate(title.trim(), {
      onSuccess: () => {
        setTitle("");
        setOpen(false);
      },
    });
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex h-fit w-72 flex-shrink-0 items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/60 px-4 py-3 text-sm font-medium text-slate-500 hover:border-slate-400 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400 dark:hover:text-slate-200"
      >
        <Plus size={16} />
        Add column
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="h-fit w-72 flex-shrink-0 rounded-xl border border-slate-200 bg-white p-3 shadow-card dark:border-slate-800 dark:bg-slate-900"
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Column title"
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="submit"
          disabled={createColumn.isPending}
          className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          Add column
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setTitle("");
          }}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X size={16} />
        </button>
      </div>
    </form>
  );
}
