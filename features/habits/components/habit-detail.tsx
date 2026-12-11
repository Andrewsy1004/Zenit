"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

import { Button, Card, CardTitle } from "@/components/ui";
import { addDays, cn, formatDate, useIntlLocale, useT } from "@/lib";

import { deleteHabit, setHabitArchived } from "../actions";
import {
  completionRate,
  currentStreak,
  formatMinutes,
  formatSchedule,
  isScheduled,
  longestStreak,
  weekdaysMondayFirst,
  weekStart,
} from "../domain";
import type { HabitCheckInDTO, HabitDTO } from "../types";

import { CheckInForm } from "./check-in-form";
import { HabitForm } from "./habit-form";

const CALENDAR_WEEKS = 18;

export function HabitDetail({ habit, today }: { habit: HabitDTO; today: string }) {
  const router = useRouter();
  const t = useT();
  const msg = t.habits;
  const locale = useIntlLocale();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const closeEdit = useCallback(() => setEditing(false), []);
  const closeDay = useCallback(() => setSelected(null), []);

  const dates = habit.checkIns.map((c) => c.date);
  const byDate = new Map(habit.checkIns.map((c) => [c.date, c]));
  const from30 = addDays(today, -29);
  const totalMinutes = habit.checkIns.reduce((sum, c) => sum + c.minutes, 0);

  const archive = () => startTransition(async () => void (await setHabitArchived(habit.id, !habit.archived)));
  const remove = () => {
    if (!window.confirm(msg.deleteConfirm)) return;
    startTransition(async () => {
      const result = await deleteHabit(habit.id);
      if (result.status === "success") router.push("/habitos");
    });
  };

  return (
    <div className="flex flex-col gap-6" aria-busy={pending}>
      <Link href="/habitos" className="text-muted hover:text-foreground text-sm">
        ← {msg.back}
      </Link>

      {editing ? (
        <Card>
          <CardTitle className="mb-4">
            {msg.edit}: {habit.name}
          </CardTitle>
          <HabitForm habit={habit} onDone={closeEdit} />
        </Card>
      ) : (
        <header className="flex flex-wrap items-start gap-3">
          <span
            aria-hidden
            className="mt-2.5 size-3.5 shrink-0 rounded-full"
            style={{ backgroundColor: habit.color }}
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold break-words">{habit.name}</h1>
            {habit.description && <p className="text-muted mt-1 text-sm break-words">{habit.description}</p>}
            <p className="text-muted mt-1 text-xs">
              {formatSchedule(habit.scheduleDays, msg)}
              {habit.targetMinutes ? ` · ${msg.target(habit.targetMinutes)}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)} disabled={pending}>
              {msg.edit}
            </Button>
            <Button size="sm" variant="ghost" onClick={archive} disabled={pending}>
              {habit.archived ? msg.restore : msg.archive}
            </Button>
            <Button size="sm" variant="ghost" onClick={remove} disabled={pending} className="text-danger">
              {t.common.delete}
            </Button>
          </div>
        </header>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={msg.streak} value={msg.days(currentStreak(dates, today, habit.scheduleDays))} />
        <Stat label={msg.bestStreak} value={msg.days(longestStreak(dates, habit.scheduleDays))} />
        <Stat label={msg.totalTime} value={formatMinutes(totalMinutes)} />
        <Stat
          label={msg.completion}
          value={`${Math.round(completionRate(dates, from30, today, habit.scheduleDays) * 100)}%`}
          hint={msg.completionHint}
        />
      </dl>

      <Card>
        <CardTitle>{msg.calendar}</CardTitle>
        <p className="text-muted mt-0.5 text-xs">{msg.calendarHint}</p>
        <Calendar
          byDate={byDate}
          today={today}
          color={habit.color}
          target={habit.targetMinutes}
          schedule={habit.scheduleDays}
          selected={selected}
          onSelect={setSelected}
        />
        {selected && (
          // Al elegir un día (calendario o historial) el formulario queda a la vista.
          <div
            key={selected}
            className="mt-4 scroll-mt-20"
            ref={(el) => el?.scrollIntoView({ block: "nearest", behavior: "smooth" })}
          >
            <p className="mb-2 text-sm font-medium">{formatDate(selected, locale)}</p>
            <CheckInForm
              key={selected}
              habitId={habit.id}
              date={selected}
              today={today}
              checkIn={byDate.get(selected)}
              suggestedMinutes={habit.targetMinutes}
              onDone={closeDay}
            />
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>{msg.history}</CardTitle>
        <History checkIns={habit.checkIns} onSelect={setSelected} />
      </Card>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="flex flex-col gap-1">
      <dt className="text-muted text-xs" title={hint}>
        {label}
      </dt>
      <dd className="text-xl font-semibold tabular-nums">{value}</dd>
    </Card>
  );
}

type CalendarProps = {
  byDate: Map<string, HabitCheckInDTO>;
  today: string;
  color: string;
  target: number | null;
  schedule: number[];
  selected: string | null;
  onSelect: (date: string) => void;
};

/**
 * Cuadrícula tipo "contribuciones": columnas = semanas (lunes a domingo), intensidad = minutos.
 * Los días de descanso (no programados) llevan borde punteado.
 */
function Calendar({ byDate, today, color, target, schedule, selected, onSelect }: CalendarProps) {
  const msg = useT().habits;
  const locale = useIntlLocale();
  const first = addDays(weekStart(today), -7 * (CALENDAR_WEEKS - 1));
  const weeks = Array.from({ length: CALENDAR_WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)),
  );
  // Escala: el objetivo diario, o el máximo registrado en el periodo.
  let max = target ?? 0;
  if (!target) for (const c of byDate.values()) if (c.date >= first) max = Math.max(max, c.minutes);

  const intensity = (c: HabitCheckInDTO | undefined) => {
    if (!c) return 0;
    if (max === 0) return 1;
    return 0.35 + 0.65 * Math.min(1, c.minutes / max);
  };

  return (
    <div className="mt-4 overflow-x-auto">
      <div className="flex gap-1">
        <div className="text-muted grid grid-rows-7 gap-1 pr-1 text-[10px] leading-none">
          {weekdaysMondayFirst(msg).map((d, i) => (
            <span key={i} className="flex size-4 items-center">
              {d}
            </span>
          ))}
        </div>
        {weeks.map((days) => (
          <div key={days[0]} className="grid grid-rows-7 gap-1">
            {days.map((day) => {
              const c = byDate.get(day);
              const future = day > today;
              const rest = !isScheduled(day, schedule);
              const label = `${formatDate(day, locale)}: ${c ? formatMinutes(c.minutes) : rest ? msg.restDay : msg.pending}`;
              return (
                <button
                  key={day}
                  type="button"
                  disabled={future}
                  title={label}
                  aria-label={label}
                  aria-pressed={selected === day}
                  onClick={() => onSelect(day)}
                  className={cn(
                    "border-border relative size-4 rounded-sm border transition disabled:invisible",
                    "focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-1",
                    rest && !c && "border-dashed opacity-60",
                    selected === day && "ring-foreground ring-2",
                    day === today && "border-foreground",
                  )}
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-[1px]"
                    style={{ backgroundColor: color, opacity: intensity(c) }}
                  />
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function History({ checkIns, onSelect }: { checkIns: HabitCheckInDTO[]; onSelect: (date: string) => void }) {
  const msg = useT().habits;
  const locale = useIntlLocale();
  if (checkIns.length === 0) return <p className="text-muted mt-2 text-sm">{msg.noHistory}</p>;
  return (
    <ul className="divide-border mt-2 max-h-96 divide-y overflow-y-auto text-sm">
      {checkIns.map((c) => (
        <li key={c.id}>
          <button
            type="button"
            onClick={() => onSelect(c.date)}
            className="hover:bg-background focus-visible:outline-ring flex w-full items-start gap-3 rounded px-1 py-2 text-left focus-visible:outline-2"
          >
            <div className="min-w-0 flex-1">
              <p className="text-muted text-xs">{formatDate(c.date, locale)}</p>
              {c.comment && <p className="break-words whitespace-pre-line">{c.comment}</p>}
            </div>
            <span className="font-medium whitespace-nowrap tabular-nums">{formatMinutes(c.minutes)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
