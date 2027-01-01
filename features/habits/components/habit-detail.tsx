"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

import { Button, Card, CardTitle } from "@/components/ui";
import { addDays, cn, formatDate, formatMonth, formatWeekday, useIntlLocale, useT } from "@/lib";

import { deleteHabit, setHabitArchived } from "../actions";
import {
  type ActivityView,
  completionRate,
  currentStreak,
  formatMinutes,
  formatPeriod,
  formatSchedule,
  groupByMonth,
  isScheduled,
  longestStreak,
  periodRange,
  weekStart,
} from "../domain";
import type { HabitCheckInDTO, HabitDTO } from "../types";

import { CheckInForm } from "./check-in-form";
import { HabitForm } from "./habit-form";
import { DayCell, MonthGrid, PeriodNav, ViewToggle, WeeksGrid } from "./period-calendar";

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
  const [view, setView] = useState<CalendarView>("recent");
  const [anchor, setAnchor] = useState(today);
  const [pending, startTransition] = useTransition();
  const closeEdit = useCallback(() => setEditing(false), []);
  const closeDay = useCallback(() => setSelected(null), []);

  // El filtro afecta al calendario y al historial; "recientes" deja el historial completo.
  const from =
    view === "recent" ? addDays(weekStart(today), -7 * (CALENDAR_WEEKS - 1)) : periodRange(view, anchor).from;
  const to = view === "recent" ? addDays(weekStart(today), 6) : periodRange(view, anchor).to;
  const history =
    view === "recent" ? habit.checkIns : habit.checkIns.filter((c) => c.date >= from && c.date <= to);
  const changeView = (next: CalendarView) => {
    setView(next);
    setSelected(null);
  };
  const changeAnchor = (next: string) => {
    setAnchor(next);
    setSelected(null);
  };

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
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div>
            <CardTitle>{msg.calendar}</CardTitle>
            <p className="text-muted mt-0.5 text-xs">{msg.calendarHint}</p>
          </div>
          <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
            {view !== "recent" && (
              <PeriodNav view={view} anchor={anchor} today={today} onChange={changeAnchor} />
            )}
            <ViewToggle
              value={view}
              options={[
                ["recent", msg.recent],
                ["month", msg.charts.month],
                ["year", msg.charts.year],
              ]}
              onChange={changeView}
            />
          </div>
        </div>
        <Calendar
          byDate={byDate}
          view={view}
          from={from}
          to={to}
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
        <CardTitle>
          {msg.history}
          {view !== "recent" && (
            <span className="text-muted font-normal"> · {formatPeriod(view, from, locale)}</span>
          )}
        </CardTitle>
        <History
          key={`${view}-${from}`}
          checkIns={history}
          emptyText={habit.checkIns.length === 0 ? msg.noHistory : msg.noHistoryPeriod}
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

type CalendarView = "recent" | ActivityView;

type CalendarProps = {
  byDate: Map<string, HabitCheckInDTO>;
  view: CalendarView;
  from: string;
  to: string;
  today: string;
  color: string;
  target: number | null;
  schedule: number[];
  selected: string | null;
  onSelect: (date: string) => void;
};

/** Cuadrícula del periodo: por semanas (recientes, año) o calendario del mes. Intensidad = minutos. */
function Calendar({
  byDate,
  view,
  from,
  to,
  today,
  color,
  target,
  schedule,
  selected,
  onSelect,
}: CalendarProps) {
  const msg = useT().habits;
  const locale = useIntlLocale();
  // Escala: el objetivo diario, o el máximo registrado en el periodo.
  let max = target ?? 0;
  if (!target) {
    for (const c of byDate.values()) if (c.date >= from && c.date <= to) max = Math.max(max, c.minutes);
  }

  const intensity = (c: HabitCheckInDTO | undefined) => {
    if (!c) return 0;
    if (max === 0) return 1;
    return 0.35 + 0.65 * Math.min(1, c.minutes / max);
  };

  const cell = (day: string) => {
    const c = byDate.get(day);
    const rest = !isScheduled(day, schedule);
    return (
      <DayCell
        key={day}
        day={day}
        today={today}
        size={view === "month" ? "lg" : "sm"}
        label={`${formatDate(day, locale)}: ${c ? formatMinutes(c.minutes) : rest ? msg.restDay : msg.pending}`}
        color={color}
        opacity={intensity(c)}
        rest={rest}
        selected={selected === day}
        onSelect={() => onSelect(day)}
      />
    );
  };

  return (
    <div className="mt-4">
      {view === "month" ? (
        <MonthGrid from={from} to={to} cell={cell} />
      ) : (
        <WeeksGrid from={from} to={to} lastDay={to < today ? to : today} cell={cell} />
      )}
    </div>
  );
}

type HistoryProps = {
  checkIns: HabitCheckInDTO[];
  emptyText: string;
  color: string;
  target: number | null;
  selected: string | null;
  onSelect: (date: string) => void;
};

/** Registros agrupados por mes. Los totales son del mes completo aunque falten filas por mostrar. */
function History({ checkIns, emptyText, color, target, selected, onSelect }: HistoryProps) {
  const msg = useT().habits;
  const locale = useIntlLocale();
  const [visible, setVisible] = useState(HISTORY_INITIAL);
  if (checkIns.length === 0) return <p className="text-muted mt-2 text-sm">{emptyText}</p>;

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
