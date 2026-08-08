"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { Trash2, MessageCircle } from "lucide-react";
import { cardSchema } from "@/lib/validations";
import { useCreateCard, useUpdateCard, useDeleteCard, useAddComment } from "@/hooks/useCards";
import Modal from "@/components/ui/Modal";
import { Input, TextArea, Select } from "@/components/ui/Input";
import Button from "@/components/ui/Button";

function toDateInputValue(date) {
  if (!date) return "";
  const d = new Date(date);
  return d.toISOString().slice(0, 10);
}

export default function CardModal({ open, onClose, boardId, board, columnId, card }) {
  const { data: session } = useSession();
  const isEditing = Boolean(card);
  const createCard = useCreateCard(boardId);
  const updateCard = useUpdateCard(boardId);
  const deleteCard = useDeleteCard(boardId);
  const addComment = useAddComment(boardId);
  const [comment, setComment] = useState("");
  const isOwner = session?.user?.id === board?.ownerId;
  const members = [board?.owner, ...(board?.collaborators ?? []).map(({ user }) => user)].filter(Boolean);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(cardSchema),
    defaultValues: {
      title: "",
      description: "",
      dueDate: "",
      priority: "MEDIUM",
      columnId: columnId,
      assigneeId: null,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: card?.title ?? "",
        description: card?.description ?? "",
        dueDate: toDateInputValue(card?.dueDate),
        priority: card?.priority ?? "MEDIUM",
        columnId: card?.columnId ?? columnId,
        assigneeId: card?.assigneeId ?? "",
      });
    }
  }, [open, card, columnId, reset]);

  const mutation = isEditing ? updateCard : createCard;

  const onSubmit = (values) => {
    if (isEditing) {
      updateCard.mutate(
        { cardId: card.id, ...values },
        { onSuccess: onClose }
      );
    } else {
      createCard.mutate(values, { onSuccess: onClose });
    }
  };

  const handleDelete = () => {
    if (!card) return;
    if (confirm(`Delete "${card.title}"?`)) {
      deleteCard.mutate(card.id, { onSuccess: onClose });
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEditing ? "Edit task" : "New task"} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          id="card-title"
          label="Title"
          placeholder="e.g. Design landing page hero"
          autoFocus
          disabled={!isOwner}
          error={errors.title?.message}
          {...register("title")}
        />

        <TextArea
          id="card-description"
          label="Description"
          placeholder="Add more detail about this task..."
          disabled={!isOwner}
          error={errors.description?.message}
          {...register("description")}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            id="card-due-date"
            label="Due date"
            type="date"
            disabled={!isOwner}
            error={errors.dueDate?.message}
            {...register("dueDate")}
          />
          <Select id="card-priority" label="Priority" disabled={!isOwner} error={errors.priority?.message} {...register("priority")}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </Select>
        </div>

        <Select id="card-assignee" label="Assignee" disabled={!isOwner} {...register("assigneeId")}>
          <option value="">Unassigned</option>
          {members.map((member) => <option key={member.id} value={member.id}>{member.name || member.email}</option>)}
        </Select>

        {mutation.isError && <p className="text-sm text-rose-600">{mutation.error.message}</p>}

        <div className="flex items-center justify-between pt-2">
          {isEditing && isOwner ? (
            <button
              type="button"
              onClick={handleDelete}
              className="flex items-center gap-1.5 text-sm font-medium text-rose-600 hover:underline"
            >
              <Trash2 size={14} />
              Delete task
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            {isOwner ? (
              <>
                <Button type="button" variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? "Saving..." : isEditing ? "Save changes" : "Create task"}
                </Button>
              </>
            ) : (
              <Button type="button" onClick={onClose}>
                Close
              </Button>
            )}
          </div>
        </div>
      </form>

      {isEditing && <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-700">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><MessageCircle size={16} /> Team discussion</div>
        <div className="max-h-40 space-y-3 overflow-y-auto">
          {card.comments?.length ? card.comments.map((item) => <div key={item.id} className="text-sm"><span className="font-medium text-slate-800 dark:text-slate-200">{item.user?.name || "Teammate"}</span><p className="mt-0.5 text-slate-600 dark:text-slate-300">{item.content}</p></div>) : <p className="text-sm text-slate-500">No comments yet. Keep the conversation with the task.</p>}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); if (comment.trim()) addComment.mutate({ cardId: card.id, content: comment.trim() }, { onSuccess: () => setComment("") }); }} className="mt-3 flex gap-2">
          <input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Write a comment..." className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
          <Button type="submit" size="sm" disabled={addComment.isPending || !comment.trim()}>Send</Button>
        </form>
      </div>}
    </Modal>
  );
}
