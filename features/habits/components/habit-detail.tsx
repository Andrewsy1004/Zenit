"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

import { Button, Card, CardTitle } from "@/components/ui";
import { addDays, cn, formatDate, formatMonth, formatWeekday, useIntlLocale, useT } from "@/lib";

import { deleteHabit, setHabitArchived } from "../actions";
import {
  completionRate,
  currentStreak,
  formatMinutes,
  formatSchedule,
  groupByMonth,
  isScheduled,
  longestStreak,
  weekdaysMondayFirst,
  weekStart,
} from "../domain";
import type { HabitCheckInDTO, HabitDTO } from "../types";

import { CheckInForm } from "./check-in-form";
import { HabitForm } from "./habit-form";
import { useScrollToTarget } from "./use-scroll-to-target";

const CALENDAR_WEEKS = 18;
/** En móvil las acciones ocupan su propia fila, con borde y altura táctil. */
const headerAction = "border-border h-10 border sm:h-8 sm:border-0";
const HISTORY_INITIAL = 12;
const HISTORY_STEP = 24;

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
          <div className="grid w-full auto-cols-fr grid-flow-col gap-2 sm:flex sm:w-auto sm:shrink-0 sm:gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setEditing(true)}
              disabled={pending}
              className={headerAction}
            >
              {msg.edit}
            </Button>
            <Button size="sm" variant="ghost" onClick={archive} disabled={pending} className={headerAction}>
              {habit.archived ? msg.restore : msg.archive}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={remove}
              disabled={pending}
              className={cn(headerAction, "text-danger")}
            >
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
            className="mt-4 scroll-mt-20 scroll-mb-24"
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
        <History
          checkIns={habit.checkIns}
          color={habit.color}
          target={habit.targetMinutes}
          selected={selected}
          onSelect={setSelected}
        />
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
  const scroller = useScrollToTarget<HTMLDivElement>(today);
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
    <div ref={scroller} className="mt-3 [scrollbar-width:thin] overflow-x-auto py-1 pr-1">
      <div className="flex w-max gap-1">
        <div className="text-muted bg-surface sticky left-0 z-1 grid grid-rows-7 gap-1 pr-1 text-[10px] leading-none">
          {weekdaysMondayFirst(msg).map((d, i) => (
            <span key={i} className="flex h-6 w-4 items-center sm:h-4">
              {d}
            </span>
          ))}
        </div>
        {weeks.map((days) => (
          <div
            key={days[0]}
            data-scroll-target={days[0] === weekStart(today) || undefined}
            className="grid grid-rows-7 gap-1"
          >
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
                    "border-border relative size-6 rounded-sm border transition disabled:invisible sm:size-4",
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

type HistoryProps = {
  checkIns: HabitCheckInDTO[];
  color: string;
  target: number | null;
  selected: string | null;
  onSelect: (date: string) => void;
};

/** Registros agrupados por mes. Los totales son del mes completo aunque falten filas por mostrar. */
function History({ checkIns, color, target, selected, onSelect }: HistoryProps) {
  const msg = useT().habits;
  const locale = useIntlLocale();
  const [visible, setVisible] = useState(HISTORY_INITIAL);
  if (checkIns.length === 0) return <p className="text-muted mt-2 text-sm">{msg.noHistory}</p>;

  const totals = new Map(groupByMonth(checkIns).map((g) => [g.month, g]));
  return (
    <div className="mt-4 flex flex-col gap-6">
      {groupByMonth(checkIns.slice(0, visible)).map(({ month, items }) => {
        const total = totals.get(month);
        return (
          <section key={month} aria-labelledby={`history-${month}`}>
            <div className="border-border flex items-baseline justify-between gap-3 border-b pb-2">
              <h3 id={`history-${month}`} className="text-sm font-medium first-letter:uppercase">
                {formatMonth(month, {}, locale)}
              </h3>
              {total && (
                <p className="text-muted text-xs tabular-nums">
                  {msg.days(total.items.length)} · {formatMinutes(total.minutes)}
                </p>
              )}
            </div>
            <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {items.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={selected === c.date}
                    onClick={() => onSelect(c.date)}
                    className={cn(
                      "border-border hover:bg-background flex h-full w-full items-center gap-3 rounded-lg border p-2 text-left transition",
                      "focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                      selected === c.date && "border-primary bg-background",
                    )}
                  >
                    <span className="sr-only">{formatDate(c.date, locale)}</span>
                    <span
                      aria-hidden
                      className="flex size-12 shrink-0 flex-col items-center justify-center gap-1 rounded-md leading-none"
                      style={{ backgroundColor: `color-mix(in srgb, ${color} 20%, transparent)` }}
                    >
                      <span className="text-[11px] first-letter:uppercase">
                        {formatWeekday(c.date, locale)}
                      </span>
                      <span className="text-base font-semibold tabular-nums">{Number(c.date.slice(8))}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      {/* La nota completa se ve al abrir el día. */}
                      <span
                        className={cn(
                          "line-clamp-2 break-words whitespace-pre-line",
                          c.comment ? "font-medium" : "text-muted",
                        )}
                      >
                        {c.comment || msg.charts.noNote}
                      </span>
                      <span className="text-muted mt-0.5 flex items-center gap-2 text-xs tabular-nums">
                        {formatMinutes(c.minutes)}
                        {target ? <TargetProgress minutes={c.minutes} target={target} color={color} /> : null}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {visible < checkIns.length && (
        <Button
          size="sm"
          variant="secondary"
          className="self-center"
          onClick={() => setVisible((n) => n + HISTORY_STEP)}
        >
          {msg.showMore}
        </Button>
      )}
    </div>
  );
}

/** Objetivo cumplido = visto; si falta, barra con el avance. */
function TargetProgress({ minutes, target, color }: { minutes: number; target: number; color: string }) {
  if (minutes >= target) {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className="text-income size-3.5" fill="none" stroke="currentColor">
        <path d="m3.5 8.5 3 3 6-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <span aria-hidden className="bg-border h-1 w-16 overflow-hidden rounded-full">
      <span
        className="block h-full rounded-full"
        style={{ backgroundColor: color, width: `${(minutes / target) * 100}%` }}
      />
    </span>
  );
}
