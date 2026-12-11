"use client";

import { useState } from "react";

import { Card, EmptyState } from "@/components/ui";
import { cn, formatMoney, useT } from "@/lib";

import { computeGoalProgress } from "../domain";
import type { GoalDTO } from "../types";

import { GoalCard } from "./goal-card";

const FILTERS = ["all", "active", "done"] as const;
type Filter = (typeof FILTERS)[number];

/** Resumen + filtro + tarjetas. El filtro es local (no cambia la consulta). */
export function GoalsBoard({ goals, today }: { goals: GoalDTO[]; today: string }) {
  const [filter, setFilter] = useState<Filter>("all");
  const msg = useT().goals;
  const filterLabels: Record<Filter, string> = {
    all: msg.filterAll,
    active: msg.filterActive,
    done: msg.filterDone,
  };

  if (goals.length === 0) {
    return (
      <Card>
        <EmptyState title={msg.empty} description={msg.emptyAction} />
      </Card>
    );
  }

  const withStatus = goals.map((goal) => ({
    goal,
    done: computeGoalProgress(goal, today).status === "completed",
  }));
  const totalSaved = goals.reduce((sum, goal) => sum + Math.max(0, goal.saved), 0);
  const activeCount = withStatus.filter((g) => !g.done).length;
  const visible = withStatus.filter((g) => filter === "all" || (filter === "done" ? g.done : !g.done));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-muted text-sm">{msg.totalSaved}</p>
          <p className="text-2xl font-semibold tabular-nums">{formatMoney(totalSaved)}</p>
          <p className="text-muted text-xs">{msg.activeCount(activeCount)}</p>
        </div>
        <div
          role="tablist"
          aria-label={msg.title}
          className="border-border bg-surface flex rounded-lg border p-0.5 text-sm sm:inline-flex"
        >
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "flex-1 rounded-md px-3 py-2 whitespace-nowrap transition sm:flex-none sm:py-1.5",
                filter === f ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {filterLabels[f]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {visible.map(({ goal }) => (
          <GoalCard key={goal.id} goal={goal} today={today} />
        ))}
      </div>
    </div>
  );
}
