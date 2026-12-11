"use client";

import { useCallback, useState, useTransition } from "react";

import { Button, Card } from "@/components/ui";
import { cn, formatDate, formatMoney, useIntlLocale, useT } from "@/lib";

import { deleteContribution, deleteGoal } from "../actions";
import { computeGoalProgress, type GoalStatus } from "../domain";
import type { GoalDTO } from "../types";

import { ContributionForm } from "./contribution-form";
import { GoalForm } from "./goal-form";

const STATUS_STYLES: Record<GoalStatus, string> = {
  completed: "bg-income/15 text-income",
  overdue: "bg-danger/15 text-danger",
  upcoming: "bg-muted/15 text-muted",
  active: "bg-primary/15 text-primary",
};

export function GoalCard({ goal, today }: { goal: GoalDTO; today: string }) {
  const [mode, setMode] = useState<"view" | "edit" | "deposit" | "withdraw">("view");
  const t = useT();
  const msg = t.goals;
  const locale = useIntlLocale();
  const [showHistory, setShowHistory] = useState(false);
  const [pending, startTransition] = useTransition();
  const close = useCallback(() => setMode("view"), []);
  const p = computeGoalProgress(goal, today);

  if (mode === "edit") {
    return (
      <Card>
        <h3 className="mb-4 font-semibold">
          {msg.edit}: {goal.name}
        </h3>
        <GoalForm today={today} goal={goal} onDone={close} />
      </Card>
    );
  }

  const statusLabel =
    p.status === "completed"
      ? msg.completed
      : p.status === "overdue"
        ? msg.overdue(-p.daysLeft)
        : p.status === "upcoming"
          ? msg.notStarted(formatDate(goal.startDate, locale))
          : p.daysLeft === 0
            ? msg.dueToday
            : msg.daysLeft(p.daysLeft);

  const remove = () => {
    if (!window.confirm(msg.deleteConfirm)) return;
    startTransition(async () => void (await deleteGoal(goal.id)));
  };

  return (
    <Card className="flex flex-col gap-4" aria-busy={pending}>
      <header className="flex items-start gap-3">
        <span
          aria-hidden
          className="mt-1.5 size-3 shrink-0 rounded-full"
          style={{ backgroundColor: goal.color }}
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{goal.name}</h3>
          {goal.description && <p className="text-muted mt-0.5 text-sm break-words">{goal.description}</p>}
        </div>
        <div className="flex shrink-0 gap-1">
          <Button size="sm" variant="ghost" onClick={() => setMode("edit")} disabled={pending}>
            {msg.edit}
          </Button>
          <Button size="sm" variant="ghost" onClick={remove} disabled={pending} className="text-danger">
            {t.common.delete}
          </Button>
        </div>
      </header>

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="text-2xl font-semibold tabular-nums">{formatMoney(p.saved)}</p>
          <p className="text-muted text-sm tabular-nums">
            {msg.of} {formatMoney(goal.targetAmount)}
          </p>
        </div>
        <div
          role="progressbar"
          aria-label={`${msg.saved} ${goal.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(p.ratio * 100)}
          className="bg-background mt-2 h-2.5 overflow-hidden rounded-full"
        >
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{ width: `${p.ratio * 100}%`, backgroundColor: goal.color }}
          />
        </div>
        <div className="text-muted mt-1.5 flex justify-between text-xs tabular-nums">
          <span>{Math.round(p.ratio * 100)}%</span>
          {p.remaining > 0 && (
            <span>
              {msg.remaining} {formatMoney(p.remaining)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={cn("rounded-full px-2 py-0.5 font-medium", STATUS_STYLES[p.status])}>
          {statusLabel}
        </span>
        <span className="text-muted">
          {formatDate(goal.startDate, locale)} – {formatDate(goal.targetDate, locale)}
        </span>
      </div>
      {p.monthlyNeeded !== null && <p className="text-sm">{msg.perMonth(formatMoney(p.monthlyNeeded))}</p>}

      {mode === "deposit" || mode === "withdraw" ? (
        <ContributionForm goalId={goal.id} kind={mode} today={today} onDone={close} />
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button onClick={() => setMode("deposit")} disabled={pending}>
            + {msg.contribute}
          </Button>
          <Button variant="secondary" onClick={() => setMode("withdraw")} disabled={pending || p.saved === 0}>
            − {msg.withdraw}
          </Button>
        </div>
      )}

      <div className="border-border border-t pt-3">
        <button
          type="button"
          aria-expanded={showHistory}
          onClick={() => setShowHistory((v) => !v)}
          className="text-muted hover:text-foreground flex w-full items-center justify-between text-sm"
        >
          <span>{msg.history(goal.contributions.length)}</span>
          <span aria-hidden className={cn("transition", showHistory && "rotate-180")}>
            ▾
          </span>
        </button>
        {showHistory && <History goal={goal} />}
      </div>
    </Card>
  );
}

function History({ goal }: { goal: GoalDTO }) {
  const t = useT();
  const locale = useIntlLocale();
  const [pending, startTransition] = useTransition();
  if (goal.contributions.length === 0) {
    return <p className="text-muted mt-2 text-sm">{t.goals.noHistory}</p>;
  }
  return (
    <ul className="divide-border mt-2 max-h-64 divide-y overflow-y-auto text-sm" aria-busy={pending}>
      {goal.contributions.map((c) => (
        <li key={c.id} className="flex items-center gap-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-muted text-xs">{formatDate(c.date, locale)}</p>
            {c.note && <p className="truncate">{c.note}</p>}
          </div>
          <span
            className={cn(
              "font-medium whitespace-nowrap tabular-nums",
              c.amount >= 0 ? "text-income" : "text-expense",
            )}
          >
            {c.amount >= 0 ? "+" : "−"}
            {formatMoney(Math.abs(c.amount))}
          </span>
          <button
            type="button"
            aria-label={`${t.common.delete} ${formatDate(c.date, locale)}`}
            disabled={pending}
            onClick={() => startTransition(async () => void (await deleteContribution(c.id)))}
            className="text-muted hover:text-danger rounded p-1 disabled:opacity-50"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              className="size-4"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}
