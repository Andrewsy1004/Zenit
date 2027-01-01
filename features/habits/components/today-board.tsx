"use client";

import Link from "next/link";
import { useCallback, useState, useTransition } from "react";

import { Button, Card, EmptyState } from "@/components/ui";
import { addDays, cn, useT } from "@/lib";

import { setHabitArchived } from "../actions";
import { currentStreak, formatMinutes, formatSchedule, isScheduled } from "../domain";
import type { HabitDTO } from "../types";

import { CheckInForm } from "./check-in-form";

/** Lista de hábitos activos con el registro de hoy, más los archivados al final. */
export function TodayBoard({ habits, today }: { habits: HabitDTO[]; today: string }) {
  const msg = useT().habits;
  const active = habits.filter((h) => !h.archived);
  const archived = habits.filter((h) => h.archived);

  if (habits.length === 0) return <EmptyState title={msg.empty} description={msg.emptyAction} />;

  return (
    <div className="flex flex-col gap-4">
      {active.length === 0 ? (
        <EmptyState title={msg.noActive} description={msg.emptyAction} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {active.map((habit) => (
            <li key={habit.id}>
              <TodayRow habit={habit} today={today} />
            </li>
          ))}
        </ul>
      )}
      {archived.length > 0 && <ArchivedList habits={archived} />}
    </div>
  );
}

function TodayRow({ habit, today }: { habit: HabitDTO; today: string }) {
  const msg = useT().habits;
  const [mode, setMode] = useState<"view" | "today" | "other">("view");
  const close = useCallback(() => setMode("view"), []);
  const checkIn = habit.checkIns.find((c) => c.date === today);
  const streak = currentStreak(
    habit.checkIns.map((c) => c.date),
    today,
    habit.scheduleDays,
  );
  const restDay = !isScheduled(today, habit.scheduleDays);

  return (
    <Card className="flex flex-col gap-3">
      <header className="flex items-start gap-3">
        <span
          aria-hidden
          className="mt-1.5 size-3 shrink-0 rounded-full"
          style={{ backgroundColor: habit.color }}
        />
        <div className="min-w-0 flex-1">
          <Link
            href={`/habitos/${habit.id}`}
            className="focus-visible:outline-ring block font-semibold break-words hover:underline focus-visible:outline-2"
          >
            {habit.name}
          </Link>
          <p className="text-muted mt-0.5 text-xs">
            {msg.streak}: {msg.days(streak)}
            {habit.targetMinutes ? ` · ${msg.target(habit.targetMinutes)}` : ""}
            {` · ${formatSchedule(habit.scheduleDays, msg)}`}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
            checkIn ? "bg-income/15 text-income" : "bg-muted/15 text-muted",
          )}
        >
          {checkIn ? `${msg.done} · ${formatMinutes(checkIn.minutes)}` : restDay ? msg.restDay : msg.pending}
        </span>
      </header>

      {checkIn?.comment && mode === "view" && (
        <p className="text-sm break-words whitespace-pre-line">{checkIn.comment}</p>
      )}

      {mode === "view" ? (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={checkIn || restDay ? "secondary" : "primary"}
            onClick={() => setMode("today")}
            className="h-10 flex-1 sm:h-8 sm:flex-none"
          >
            {checkIn ? msg.edit : `✓ ${msg.markDone}`}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setMode("other")}
            className="h-10 flex-1 sm:h-8 sm:flex-none"
          >
            {msg.addDay}
          </Button>
        </div>
      ) : (
        <CheckInForm
          key={mode}
          habitId={habit.id}
          date={mode === "today" ? today : addDays(today, -1)}
          today={today}
          checkIn={mode === "today" ? checkIn : undefined}
          editableDate={mode === "other"}
          suggestedMinutes={habit.targetMinutes}
          onDone={close}
        />
      )}
    </Card>
  );
}

function ArchivedList({ habits }: { habits: HabitDTO[] }) {
  const msg = useT().habits;
  const [pending, startTransition] = useTransition();
  return (
    <details className="text-sm">
      <summary className="text-muted hover:text-foreground cursor-pointer">
        {msg.archivedSection(habits.length)}
      </summary>
      <ul className="divide-border mt-2 divide-y" aria-busy={pending}>
        {habits.map((habit) => (
          <li key={habit.id} className="flex items-center gap-3 py-2">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: habit.color }}
            />
            <Link href={`/habitos/${habit.id}`} className="min-w-0 flex-1 truncate hover:underline">
              {habit.name}
            </Link>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => startTransition(async () => void (await setHabitArchived(habit.id, false)))}
            >
              {msg.restore}
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}
