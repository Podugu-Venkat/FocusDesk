"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Something went wrong");
  }
  return data;
}

export function useBoards() {
  return useQuery({
    queryKey: ["boards"],
    queryFn: () => fetchJson("/api/boards"),
    select: (data) => data.boards,
  });
}

export function useCreateBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (title) =>
      fetchJson("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["boards"] }),
  });
}

export function useRenameBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, title }) =>
      fetchJson(`/api/boards/${boardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["boards"] });
      queryClient.invalidateQueries({ queryKey: ["board", variables.boardId] });
    },
  });
}

export function useDeleteBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (boardId) => fetchJson(`/api/boards/${boardId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["boards"] }),
  });
}

export function useInviteCollaborator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, email }) =>
      fetchJson(`/api/boards/${boardId}/collaborators`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      }),
    onSuccess: (_data, { boardId }) =>
      queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useRemoveCollaborator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, userId }) =>
      fetchJson(`/api/boards/${boardId}/collaborators?userId=${userId}`, { method: "DELETE" }),
    onSuccess: (_data, { boardId }) =>
      queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}
