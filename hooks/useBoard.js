"use client";

import { useQuery } from "@tanstack/react-query";

async function fetchJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Something went wrong");
  }
  return data;
}

export function useBoard(boardId) {
  return useQuery({
    queryKey: ["board", boardId],
    queryFn: () => fetchJson(`/api/boards/${boardId}`),
    select: (data) => data.board,
    enabled: Boolean(boardId),
  });
}
