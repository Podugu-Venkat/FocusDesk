"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { differenceInCalendarDays, format } from "date-fns";
import { CalendarDays, AlignLeft, MessageCircle } from "lucide-react";
import PriorityBadge from "@/components/ui/Badge";
import { isOverdue, cn } from "@/lib/utils";

function dueLabel(dueDate) {
  if (!dueDate) return null;

  const today = new Date();
  const diff = differenceInCalendarDays(new Date(dueDate), new Date(today.toDateString()));

  if (diff < 0) return "Overdue";
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  if (diff <= 7) return `Due in ${diff} days`;
  return format(new Date(dueDate), "MMM d");
}

export default function Card({ card, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: "card", card },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const overdue = isOverdue(card.dueDate);
  const dueText = dueLabel(card.dueDate);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-lg border border-slate-200 bg-white p-3 shadow-card transition-shadow hover:shadow-popover dark:border-slate-700 dark:bg-slate-800",
        isDragging && "opacity-40"
      )}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <h4 className="text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
          {card.title}
        </h4>
      </div>

      {card.description && (
        <p className="mb-2 flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400">
          <AlignLeft size={12} className="mt-0.5 flex-shrink-0" />
          <span className="line-clamp-2">{card.description}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <PriorityBadge priority={card.priority} />
        {card.dueDate && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
              overdue
                ? "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300"
                : dueText === "Due today" || dueText === "Due tomorrow"
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
            )}
          >
            <CalendarDays size={12} />
            {dueText}
          </span>
        )}
        {card.comments?.length > 0 && <span className="inline-flex items-center gap-1 text-xs text-slate-400"><MessageCircle size={12} /> {card.comments.length}</span>}
        {card.assignee && <span title={card.assignee.name || card.assignee.email} className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700 dark:bg-brand-900/50 dark:text-brand-200">{(card.assignee.name || card.assignee.email)[0].toUpperCase()}</span>}
      </div>
    </div>
  );
}
