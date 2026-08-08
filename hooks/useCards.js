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

export function useCreateCard(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      fetchJson("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useUpdateCard(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, ...payload }) =>
      fetchJson(`/api/cards/${cardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useDeleteCard(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cardId) => fetchJson(`/api/cards/${cardId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useAddComment(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, content }) =>
      fetchJson(`/api/cards/${cardId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

// Used after a drag-and-drop operation to persist new positions/columns in bulk.
export function useReorderCards(boardId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cards) =>
      fetchJson("/api/cards/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, cards }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
    onError: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}
