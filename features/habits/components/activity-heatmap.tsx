"use client";

import { type ReactNode, useState } from "react";

import { ChartCard, useChartPalette } from "@/components/charts";
import { Button, Select } from "@/components/ui";
import { addDays, cn, daysBetween, formatDate, fromIsoDate, useIntlLocale, useT } from "@/lib";

import {
  activityByDay,
  type ActivityView,
  formatMinutes,
  isScheduled,
  periodRange,
  shiftPeriod,
  weekdaysMondayFirst,
  weekStart,
} from "../domain";
import type { HabitDTO } from "../types";

const ALL = "all";

type Props = { habits: HabitDTO[]; today: string; className?: string };

/**
 * Mapa de actividad tipo "contribuciones": un cuadro por día del año o del mes, relleno si hubo
 * registro. Se puede filtrar por hábito o ver todos juntos.
 */
export function ActivityHeatmap({ habits, today, className }: Props) {
  const t = useT();
  const msg = t.habits.charts;
  const locale = useIntlLocale();
  const p = useChartPalette();
  const [view, setView] = useState<ActivityView>("year");
  const [anchor, setAnchor] = useState(today);
  const [habitId, setHabitId] = useState(ALL);

  const habit = habits.find((h) => h.id === habitId);
  const selected = habit ? [habit] : habits;
  const color = habit?.color ?? p.line;
  const activity = activityByDay(selected.map((h) => h.checkIns));

  const { from, to } = periodRange(view, anchor);
  const lastDay = to < today ? to : today;
  const elapsed = from <= today ? daysBetween(from, lastDay) : [];
  const active = elapsed.filter((d) => activity.has(d));
  const atCurrent = shiftPeriod(view, anchor, 1) > today;

  // Escala de intensidad: el máximo de minutos del periodo.
  const max = Math.max(0, ...active.map((d) => activity.get(d)!.minutes));

  const periodLabel = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    ...(view === "month" ? { month: "long" } : {}),
    timeZone: "UTC",
  }).format(fromIsoDate(from));

  const cell = (day: string, size: "sm" | "lg") => {
    const a = activity.get(day);
    const future = day > today;
    const rest = habit ? !isScheduled(day, habit.scheduleDays) : false;
    const detail = a
      ? habit
        ? formatMinutes(a.minutes)
        : `${formatMinutes(a.minutes)} · ${msg.habitsDone(a.count)}`
      : rest
        ? t.habits.restDay
        : msg.noActivity;
    const label = `${formatDate(day, locale)}: ${detail}`;
    const opacity = !a ? 0 : max === 0 ? 1 : 0.35 + 0.65 * Math.min(1, a.minutes / max);
    return (
      <div
        key={day}
        role="img"
        title={label}
        aria-label={label}
        className={cn(
          "border-border relative rounded-sm border",
          size === "sm" ? "size-3.5" : "flex size-9 items-center justify-center sm:size-11",
          future && "invisible",
          rest && !a && "border-dashed opacity-60",
          day === today && "border-foreground",
        )}
      >
        <span
          aria-hidden
          className="absolute inset-0 rounded-[1px]"
          style={{ backgroundColor: color, opacity }}
        />
        {size === "lg" && (
          <span aria-hidden className={cn("relative text-xs tabular-nums", a ? "font-semibold" : "text-muted")}>
            {Number(day.slice(8))}
          </span>
        )}
      </div>
    );
  };

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        aria-label={msg.filterHabit}
        value={habitId}
        onChange={(e) => setHabitId(e.target.value)}
        className="h-8 w-auto max-w-48"
      >
        <option value={ALL}>{msg.allHabits}</option>
        {habits.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
          </option>
        ))}
      </Select>
      <div className="border-border flex rounded-lg border p-0.5" role="group">
        {(["year", "month"] as const).map((v) => (
          <Button
            key={v}
            size="sm"
            variant={view === v ? "secondary" : "ghost"}
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className="h-7"
          >
            {v === "year" ? msg.year : msg.month}
          </Button>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="ghost"
          aria-label={msg.previous}
          onClick={() => setAnchor(shiftPeriod(view, anchor, -1))}
        >
          ‹
        </Button>
        <span className="min-w-28 text-center text-sm font-medium capitalize tabular-nums">{periodLabel}</span>
        <Button
          size="sm"
          variant="ghost"
          aria-label={msg.next}
          disabled={atCurrent}
          onClick={() => setAnchor(shiftPeriod(view, anchor, 1))}
        >
          ›
        </Button>
      </div>
    </div>
  );

  return (
    <ChartCard
      className={className}
      title={msg.activity}
      hint={msg.activityHint}
      legend={controls}
      table={{
        headers: [msg.day, msg.total],
        rows: active.map((d) => [formatDate(d, locale), formatMinutes(activity.get(d)!.minutes)]),
      }}
    >
      {view === "year" ? (
        <YearGrid from={from} to={to} cell={(d) => cell(d, "sm")} />
      ) : (
        <MonthGrid from={from} to={to} cell={(d) => cell(d, "lg")} />
      )}
      <p className="text-muted mt-3 text-xs">{msg.activeDays(active.length, elapsed.length)}</p>
    </ChartCard>
  );
}

type GridProps = { from: string; to: string; cell: (day: string) => ReactNode };

/** Columnas = semanas (lunes a domingo); los días fuera del año quedan vacíos. */
function YearGrid({ from, to, cell }: GridProps) {
  const msg = useT().habits;
  const locale = useIntlLocale();
  const weeks = weekColumns(from, to);
  const monthFmt = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-flex flex-col gap-1">
        <div className="flex gap-1 pl-6">
          {weeks.map((days, w) => {
            const first = days.find((d) => d >= from && d <= to)!;
            const prev = w > 0 ? weeks[w - 1].find((d) => d >= from && d <= to)! : null;
            const showMonth = !prev || prev.slice(5, 7) !== first.slice(5, 7);
            return (
              <span key={days[0]} className="text-muted relative h-3 w-3.5 shrink-0 text-[10px] leading-none">
                {showMonth && (
                  <span className="absolute left-0 whitespace-nowrap">
                    {monthFmt.format(fromIsoDate(first)).replace(".", "")}
                  </span>
                )}
              </span>
            );
          })}
        </div>
        <div className="flex gap-1">
          <div className="text-muted grid w-5 grid-rows-7 gap-1 text-[10px] leading-none">
            {weekdaysMondayFirst(msg).map((d, i) => (
              <span key={i} className="flex h-3.5 items-center">
                {i % 2 === 0 ? d : ""}
              </span>
            ))}
          </div>
          {weeks.map((days) => (
            <div key={days[0]} className="grid grid-rows-7 gap-1">
              {days.map((day) =>
                day < from || day > to ? <span key={day} className="size-3.5" /> : cell(day),
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Calendario del mes: filas = semanas, columnas lunes a domingo. */
function MonthGrid({ from, to, cell }: GridProps) {
  const msg = useT().habits;
  const weeks = weekColumns(from, to);

  return (
    <div className="inline-grid grid-cols-7 gap-1.5">
      {weekdaysMondayFirst(msg).map((d, i) => (
        <span key={i} className="text-muted text-center text-xs">
          {d}
        </span>
      ))}
      {weeks.flat().map((day) =>
        day < from || day > to ? <span key={day} className="size-9 sm:size-11" /> : cell(day),
      )}
    </div>
  );
}

/** Semanas completas (lunes a domingo) que cubren `from`..`to`. */
function weekColumns(from: string, to: string): string[][] {
  const out: string[][] = [];
  for (let start = weekStart(from); start <= to; start = addDays(start, 7)) {
    out.push(Array.from({ length: 7 }, (_, d) => addDays(start, d)));
  }
  return out;
}
