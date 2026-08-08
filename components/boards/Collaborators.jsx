"use client";

import { useState } from "react";
import { UserPlus, X } from "lucide-react";
import { useSession } from "next-auth/react";
import { useInviteCollaborator, useRemoveCollaborator } from "@/hooks/useBoards";
import Button from "@/components/ui/Button";

export default function Collaborators({ board }) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const invite = useInviteCollaborator();
  const remove = useRemoveCollaborator();
  const isOwner = session?.user?.id === board.ownerId;
  const members = board.collaborators ?? [];

  const submit = (event) => {
    event.preventDefault();
    setError("");
    invite.mutate(
      { boardId: board.id, email: email.trim() },
      {
        onSuccess: () => {
          setEmail("");
          setOpen(false);
        },
        onError: (err) => setError(err.message),
      }
    );
  };

  return (
    <div className="relative ml-auto">
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <span className="flex -space-x-1.5">
          {members.slice(0, 3).map(({ user }) => (
            <span key={user.id} className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-brand-500 text-[9px] text-white dark:border-slate-800">
              {(user.name || user.email)[0].toUpperCase()}
            </span>
          ))}
        </span>
        {members.length ? `${members.length + 1} members` : "Share"}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-30 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-popover dark:border-slate-700 dark:bg-slate-900">
          <p className="font-medium text-slate-900 dark:text-slate-100">Project collaborators</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Collaborators can view and update this board.</p>
          <div className="mt-3 space-y-2">
            <Member user={board.owner} label="Owner" />
            {members.map(({ user }) => (
              <Member key={user.id} user={user} onRemove={isOwner ? () => remove.mutate({ boardId: board.id, userId: user.id }) : undefined} />
            ))}
          </div>
          {isOwner && (
            <form onSubmit={submit} className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="teammate@email.com" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
              <Button type="submit" size="sm" className="mt-2 w-full" disabled={invite.isPending || !email.trim()}>
                <UserPlus size={14} /> {invite.isPending ? "Adding..." : "Add collaborator"}
              </Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function Member({ user, label, onRemove }) {
  if (!user) return null;
  return <div className="flex items-center gap-2 text-sm"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-xs font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200">{(user.name || user.email)[0].toUpperCase()}</span><span className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-200">{user.name || user.email}</span><span className="text-xs text-slate-400">{label}</span>{onRemove && <button onClick={onRemove} aria-label={`Remove ${user.name || user.email}`} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><X size={14} /></button>}</div>;
}
