"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Something went wrong");
  }
  return data;
}

export function useCreateColumn(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (title) =>
      fetchJson(`/api/boards/${boardId}/columns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useRenameColumn(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ columnId, title }) =>
      fetchJson(`/api/columns/${columnId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useDeleteColumn(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (columnId) => fetchJson(`/api/columns/${columnId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useReorderColumns(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (columns) =>
      fetchJson(`/api/columns/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, columns }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}
