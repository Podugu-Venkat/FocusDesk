"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  LayoutGrid,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  differenceInCalendarDays,
  format,
  formatDistanceToNow,
  isBefore,
  startOfToday,
} from "date-fns";

function activityLabel(action) {
  return action
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function StatCard({ icon: Icon, label, value, hint, tone = "slate" }) {
  const toneClasses = {
    slate: "border-slate-200 bg-white/90 text-slate-900 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-100",
    amber:
      "border-amber-200 bg-amber-50/90 text-amber-950 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-100",
    rose:
      "border-rose-200 bg-rose-50/90 text-rose-950 dark:border-rose-900/50 dark:bg-rose-900/20 dark:text-rose-100",
    emerald:
      "border-emerald-200 bg-emerald-50/90 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-900/20 dark:text-emerald-100",
  };

  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${toneClasses[tone]}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-current/60">
            {label}
          </p>
          <p className="text-2xl font-semibold">{value}</p>
        </div>
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-black/5 dark:bg-white/10">
          <Icon size={20} />
        </span>
      </div>
      {hint && <p className="mt-3 text-sm text-current/70">{hint}</p>}
    </div>
  );
}

export default function BoardInsights({ board }) {
  const insight = useMemo(() => {
    const columns = board.columns ?? [];
    const cards = columns.flatMap((column) => column.cards.map((card) => ({ ...card, column })));
    const today = startOfToday();

    const doneColumn = columns.find((column) =>
      /done|complete|closed|resolved/i.test(column.title)
    );
    const doneCardCount = doneColumn ? doneColumn.cards.length : 0;

    const overdueCards = cards.filter(
      (card) => card.dueDate && isBefore(new Date(card.dueDate), today)
    );
    const dueSoonCards = cards.filter((card) => {
      if (!card.dueDate) return false;
      const diff = differenceInCalendarDays(new Date(card.dueDate), today);
      return diff >= 0 && diff <= 3;
    });
    const highPriorityCards = cards.filter((card) => card.priority === "HIGH");
    const upcomingCards = cards
      .filter((card) => card.dueDate && !isBefore(new Date(card.dueDate), today))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    const bottleneckColumn = columns
      .map((column) => ({ ...column, count: column.cards.length }))
      .sort((a, b) => b.count - a.count)[0];
    const completionRate = cards.length ? Math.round((doneCardCount / cards.length) * 100) : 0;
    const nextDue = upcomingCards[0] ?? null;
    const recentActivity = board.activity ?? [];

    return {
      cards,
      doneCardCount,
      overdueCards,
      dueSoonCards,
      highPriorityCards,
      completionRate,
      nextDue,
      bottleneckColumn,
      recentActivity,
    };
  }, [board]);

  const healthTone =
    insight.overdueCards.length > 0
      ? "rose"
      : insight.dueSoonCards.length > 0
        ? "amber"
        : "emerald";

  const healthLabel =
    insight.overdueCards.length > 0
      ? `${insight.overdueCards.length} overdue`
      : insight.dueSoonCards.length > 0
        ? `${insight.dueSoonCards.length} due soon`
        : "On track";

  const healthClasses = {
    rose: "border-rose-400/30 bg-rose-500/10 text-rose-100",
    amber: "border-amber-400/30 bg-amber-500/10 text-amber-100",
    emerald: "border-emerald-400/30 bg-emerald-500/10 text-emerald-100",
  };

  return (
    <section className="mb-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-5 text-white shadow-xl shadow-slate-900/10 dark:border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.22em] text-white/70">
              <Sparkles size={12} />
              Board Pulse
            </div>
            <h2 className="text-2xl font-semibold">A quick read on this board</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
              This panel turns the raw Kanban columns into a project snapshot: what is urgent,
              what is slipping, and where the work is piling up.
            </p>
          </div>
          <div
            className={`rounded-2xl border px-4 py-3 ${healthClasses[healthTone]}`}
          >
            <p className="text-xs uppercase tracking-[0.18em] text-white/50">Board health</p>
            <p className="mt-1 text-xl font-semibold">{healthLabel}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={LayoutGrid}
            label="Cards"
            value={insight.cards.length}
            hint={`${insight.doneCardCount} in a done column | ${insight.highPriorityCards.length} high priority`}
            tone="slate"
          />
          <StatCard
            icon={AlertTriangle}
            label="Overdue"
            value={insight.overdueCards.length}
            hint="Needs attention first"
            tone="rose"
          />
          <StatCard
            icon={Clock3}
            label="Due soon"
            value={insight.dueSoonCards.length}
            hint="Within the next 3 days"
            tone="amber"
          />
          <StatCard
            icon={TrendingUp}
            label="Completion"
            value={`${insight.completionRate}%`}
            hint="Based on the done column"
            tone="emerald"
          />
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-white/50">Next up</p>
            {insight.nextDue ? (
              <>
                <p className="mt-2 text-base font-semibold">{insight.nextDue.title}</p>
                <p className="mt-1 text-sm text-white/70">
                  Due {format(new Date(insight.nextDue.dueDate), "MMM d")} |{" "}
                  {formatDistanceToNow(new Date(insight.nextDue.dueDate), { addSuffix: true })}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-white/70">No upcoming due dates on this board.</p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-white/50">Bottleneck</p>
            {insight.bottleneckColumn ? (
              <>
                <p className="mt-2 text-base font-semibold">{insight.bottleneckColumn.title}</p>
                <p className="mt-1 text-sm text-white/70">
                  {insight.bottleneckColumn.count} cards are sitting here right now.
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-white/70">No columns yet.</p>
            )}
          </div>
        </div>
      </div>

      <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              Recent activity
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
              What changed lately
            </h3>
          </div>
          <CheckCircle2 className="text-emerald-500" size={18} />
        </div>

        <div className="mt-4 space-y-3">
          {insight.recentActivity.length > 0 ? (
            insight.recentActivity.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {activityLabel(item.action)}
                  </p>
                  <span className="shrink-0 text-xs text-slate-400">
                    {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {item.message}
                </p>
                {item.actor && (
                  <p className="mt-2 text-xs font-medium text-brand-600 dark:text-brand-300">
                    {item.actor.name || item.actor.email}
                  </p>
                )}
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              No activity yet. As you add, move, and finish cards, the board will narrate itself
              here.
            </div>
          )}
        </div>
      </aside>
    </section>
  );
}
