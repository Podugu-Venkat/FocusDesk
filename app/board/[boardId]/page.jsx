"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import { useBoard } from "@/hooks/useBoard";
import BoardHeader from "@/components/boards/BoardHeader";
import BoardInsights from "@/components/boards/BoardInsights";
import SearchFilterBar from "@/components/kanban/SearchFilterBar";
import Board from "@/components/kanban/Board";

export default function BoardPage() {
  const { boardId } = useParams();
  const { data: board, isLoading, isError } = useBoard(boardId);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("ALL");

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
        {isLoading && (
          <div className="flex items-center justify-center py-24 text-slate-400">
            Loading board...
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-slate-500 dark:text-slate-400">
              This board doesn&apos;t exist or you don&apos;t have access to it.
            </p>
          </div>
        )}

        {board && (
          <>
            <BoardHeader board={board} />
            <BoardInsights board={board} />
            <SearchFilterBar
              search={search}
              onSearchChange={setSearch}
              priority={priority}
              onPriorityChange={setPriority}
            />
            <Board boardId={boardId} board={board} search={search} priorityFilter={priority} />
          </>
        )}
      </main>
    </div>
  );
}
