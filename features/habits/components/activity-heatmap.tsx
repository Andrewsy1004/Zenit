"use client";

import { useState } from "react";

import { ChartCard, useChartPalette } from "@/components/charts";
import { Button, Select } from "@/components/ui";
import { daysBetween, formatDate, useIntlLocale, useT } from "@/lib";

import { activityByDay, type ActivityView, formatMinutes, isScheduled, periodRange } from "../domain";
import type { HabitDTO } from "../types";

import { DayCell, MonthGrid, PeriodNav, ViewToggle, WeeksGrid } from "./period-calendar";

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
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const habit = habits.find((h) => h.id === habitId);
  const selected = habit ? [habit] : habits;
  const color = habit?.color ?? p.line;
  const activity = activityByDay(selected.map((h) => h.checkIns));

  const { from, to } = periodRange(view, anchor);
  const lastDay = to < today ? to : today;
  const elapsed = from <= today ? daysBetween(from, lastDay) : [];
  const active = elapsed.filter((d) => activity.has(d));

  // Escala de intensidad: el máximo de minutos del periodo.
  const max = Math.max(0, ...active.map((d) => activity.get(d)!.minutes));

  const cell = (day: string, size: "sm" | "lg") => {
    const a = activity.get(day);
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
    const isSelected = day === selectedDay;
    return (
      <DayCell
        key={day}
        day={day}
        today={today}
        size={size}
        label={label}
        color={color}
        opacity={opacity}
        rest={rest}
        selected={isSelected}
        onSelect={() => setSelectedDay(isSelected ? null : day)}
      />
    );
  };

  const changeView = (v: ActivityView) => {
    setView(v);
    setSelectedDay(null);
  };
  const changeAnchor = (next: string) => {
    setAnchor(next);
    setSelectedDay(null);
  };

  const controls = (
    <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
      <Select
        aria-label={msg.filterHabit}
        value={habitId}
        onChange={(e) => {
          setHabitId(e.target.value);
          setSelectedDay(null);
        }}
        className="sm:w-auto sm:max-w-48"
      >
        <option value={ALL}>{msg.allHabits}</option>
        {habits.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
          </option>
        ))}
      </Select>
      <ViewToggle
        value={view}
        options={[
          ["year", msg.year],
          ["month", msg.month],
        ]}
        onChange={changeView}
      />
      <PeriodNav view={view} anchor={anchor} today={today} onChange={changeAnchor} />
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
        <WeeksGrid from={from} to={to} lastDay={lastDay} cell={(d) => cell(d, "sm")} />
      ) : (
        <MonthGrid from={from} to={to} cell={(d) => cell(d, "lg")} />
      )}
      {selectedDay && (
        <DayDetail
          day={selectedDay}
          habits={selected}
          showNames={!habit}
          rest={habit ? !isScheduled(selectedDay, habit.scheduleDays) : false}
          onClose={() => setSelectedDay(null)}
        />
      )}
      <p className="text-muted mt-3 text-xs">{msg.activeDays(active.length, elapsed.length)}</p>
    </ChartCard>
  );
}

/** Registros de un día para los hábitos dados, en el orden de los hábitos. */
function entriesForDay(habits: HabitDTO[], day: string) {
  return habits.flatMap((habit) => {
    const checkIn = habit.checkIns.find((c) => c.date === day);
    return checkIn ? [{ habit, checkIn }] : [];
  });
}

type DayDetailProps = {
  day: string;
  habits: HabitDTO[];
  /** Muestra el nombre del hábito (vista "todos"). */
  showNames: boolean;
  rest: boolean;
  onClose: () => void;
};

/** Panel con las notas y el tiempo registrado del día seleccionado. */
function DayDetail({ day, habits, showNames, rest, onClose }: DayDetailProps) {
  const t = useT();
  const msg = t.habits.charts;
  const locale = useIntlLocale();
  const entries = entriesForDay(habits, day);
  const total = entries.reduce((sum, e) => sum + e.checkIn.minutes, 0);

  return (
    <div className="border-border mt-4 rounded-lg border p-3 text-sm">
      <div className="flex items-center gap-3">
        <p className="flex-1 font-medium">{formatDate(day, locale)}</p>
        {entries.length > 0 && <span className="font-medium tabular-nums">{formatMinutes(total)}</span>}
        <Button size="sm" variant="ghost" aria-label={msg.closeDetail} onClick={onClose} className="h-7">
          ×
        </Button>
      </div>
      {entries.length === 0 ? (
        <p className="text-muted mt-1">{rest ? t.habits.restDay : msg.noActivity}</p>
      ) : (
        <ul className="divide-border mt-1 divide-y">
          {entries.map(({ habit, checkIn }) => (
            <li key={checkIn.id} className="flex items-start gap-3 py-2">
              <span
                aria-hidden
                className="mt-1.5 size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: habit.color }}
              />
              <div className="min-w-0 flex-1">
                {showNames && <p className="font-medium">{habit.name}</p>}
                {checkIn.comment ? (
                  <p className="break-words whitespace-pre-line">{checkIn.comment}</p>
                ) : (
                  <p className="text-muted">{msg.noNote}</p>
                )}
              </div>
              <span className="whitespace-nowrap tabular-nums">{formatMinutes(checkIn.minutes)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
