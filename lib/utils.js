import clsx from "clsx";

export function cn(...inputs) {
  return clsx(...inputs);
}

export const PRIORITY_STYLES = {
  LOW: {
    label: "Low",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  MEDIUM: {
    label: "Medium",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  HIGH: {
    label: "High",
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
    dot: "bg-rose-500",
  },
};

export function formatDate(date) {
  if (!date) return null;
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function isOverdue(date) {
  if (!date) return false;
  return new Date(date) < new Date(new Date().toDateString());
}
