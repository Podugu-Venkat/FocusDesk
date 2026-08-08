"use client";

import { useState } from "react";
import { Plus, LayoutGrid } from "lucide-react";
import { useBoards } from "@/hooks/useBoards";
import BoardCard from "@/components/boards/BoardCard";
import CreateBoardModal from "@/components/boards/CreateBoardModal";
import Button from "@/components/ui/Button";

export default function DashboardPage() {
  const { data: boards, isLoading, isError } = useBoards();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Your boards
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pick a board to keep organizing your work
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            New board
          </Button>
        </div>
      </div>


      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      )}

      {isError && (
        <p className="text-sm text-rose-600">Failed to load boards. Please refresh the page.</p>
      )}

      {!isLoading && boards?.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-16 text-center dark:border-slate-700">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
            <LayoutGrid size={22} />
          </div>
          <h3 className="font-medium text-slate-900 dark:text-slate-100">No boards yet</h3>
          <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
            Create your first board to start organizing tasks with columns and cards.
          </p>
          <Button className="mt-4" onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            Create a board
          </Button>
        </div>
      )}

      {boards?.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {boards.map((board) => (
            <BoardCard key={board.id} board={board} />
          ))}
        </div>
      )}

      <CreateBoardModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
