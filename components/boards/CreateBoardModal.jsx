"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { boardSchema } from "@/lib/validations";
import { useCreateBoard } from "@/hooks/useBoards";
import Modal from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function CreateBoardModal({ open, onClose }) {
  const createBoard = useCreateBoard();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(boardSchema) });

  const onSubmit = (values) => {
    createBoard.mutate(values.title, {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Create a new board">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          id="board-title"
          label="Board title"
          placeholder="e.g. Product Roadmap"
          autoFocus
          error={errors.title?.message}
          {...register("title")}
        />
        {createBoard.isError && (
          <p className="text-sm text-rose-600">{createBoard.error.message}</p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={createBoard.isPending}>
            {createBoard.isPending ? "Creating..." : "Create board"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
