"use client";

// Piezas compartidas por el mapa de actividad (estadísticas) y el calendario del detalle de un hábito.
import type { ReactNode } from "react";

import { Button } from "@/components/ui";
import { addDays, cn, fromIsoDate, useIntlLocale, useT } from "@/lib";

import {
  type ActivityView,
  formatPeriod,
  periodRange,
  shiftPeriod,
  weekdaysMondayFirst,
  weekStart,
} from "../domain";

import { useScrollToTarget } from "./use-scroll-to-target";

type ViewToggleProps<V extends string> = {
  value: V;
  options: readonly (readonly [V, string])[];
  onChange: (view: V) => void;
};

/** Selector segmentado de vista. */
export function ViewToggle<V extends string>({ value, options, onChange }: ViewToggleProps<V>) {
  return (
    <div className="border-border flex rounded-lg border p-0.5" role="group">
      {options.map(([v, label]) => (
        <Button
          key={v}
          size="sm"
          variant={value === v ? "secondary" : "ghost"}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className="h-7"
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

type PeriodNavProps = {
  view: ActivityView;
  /** Cualquier día del periodo mostrado (YYYY-MM-DD). */
  anchor: string;
  today: string;
  onChange: (anchor: string) => void;
};

/** Periodo actual con anterior / siguiente; no avanza más allá del periodo de hoy. */
export function PeriodNav({ view, anchor, today, onChange }: PeriodNavProps) {
  const msg = useT().habits.charts;
  const locale = useIntlLocale();
  const next = shiftPeriod(view, anchor, 1);
  return (
    <div className="flex items-center gap-1">
      <Button
        size="sm"
        variant="ghost"
        aria-label={msg.previous}
        onClick={() => onChange(shiftPeriod(view, anchor, -1))}
      >
        ‹
      </Button>
      <span
        aria-live="polite"
        className="min-w-28 text-center text-sm font-medium tabular-nums first-letter:uppercase"
      >
        {formatPeriod(view, periodRange(view, anchor).from, locale)}
      </span>
      <Button
        size="sm"
        variant="ghost"
        aria-label={msg.next}
        disabled={next > today}
        onClick={() => onChange(next)}
      >
        ›
      </Button>
    </div>
  );
}

type DayCellProps = {
  day: string;
  today: string;
  /** sm = vista por semanas; lg = vista de mes, con el número del día. */
  size: "sm" | "lg";
  label: string;
  color: string;
  /** 0 = sin registro. */
  opacity: number;
  rest: boolean;
  selected: boolean;
  onSelect: () => void;
};

/** Cuadro de un día. Los días de descanso sin registro llevan borde punteado. */
export function DayCell({ day, today, size, label, color, opacity, rest, selected, onSelect }: DayCellProps) {
  const future = day > today;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={selected}
      disabled={future}
      onClick={onSelect}
      className={cn(
        "border-border relative cursor-pointer rounded-sm border",
        "focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-1",
        size === "sm"
          ? "size-6 sm:size-3.5"
          : "flex aspect-square w-full items-center justify-center sm:size-11",
        // Los días futuros se insinúan para que la cuadrícula no quede vacía a inicios de año.
        future && "cursor-default opacity-40",
        rest && opacity === 0 && "border-dashed opacity-60",
        day === today && "border-foreground",
        selected && "outline-ring outline-2 outline-offset-1",
      )}
    >
      <span
        aria-hidden
        className="absolute inset-0 rounded-[1px]"
        style={{ backgroundColor: color, opacity }}
      />
      {size === "lg" && (
        <span
          aria-hidden
          className={cn("relative text-xs tabular-nums", opacity > 0 ? "font-semibold" : "text-muted")}
        >
          {Number(day.slice(8))}
        </span>
      )}
    </button>
  );
}

type GridProps = { from: string; to: string; cell: (day: string) => ReactNode };

/** Columnas = semanas (lunes a domingo); los días fuera de `from`..`to` quedan vacíos. */
export function WeeksGrid({ from, to, lastDay, cell }: GridProps & { lastDay: string }) {
  const scroller = useScrollToTarget<HTMLDivElement>(lastDay);
  const msg = useT().habits;
  const locale = useIntlLocale();
  const weeks = weekColumns(from, to);
  const inRange = (day: string) => day >= from && day <= to;
  const monthOf = (days: string[]) => days.find(inRange)!.slice(0, 7);
  const monthFmt = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });

  return (
    <div ref={scroller} className="[scrollbar-width:thin] overflow-x-auto p-1 pl-0">
      <div className="inline-flex flex-col gap-1">
        <div className="flex gap-1">
          {/* Tapa las etiquetas de mes que pasan por debajo de la columna fija. */}
          <span aria-hidden className="bg-surface sticky left-0 z-1 h-3 w-5 shrink-0" />
          {weeks.map((days, w) => {
            const month = monthOf(days);
            // Si el primer mes solo ocupa una columna, su etiqueta chocaría con la siguiente.
            const showMonth =
              w === 0 ? !weeks[1] || monthOf(weeks[1]) === month : monthOf(weeks[w - 1]) !== month;
            const first = days.find(inRange)!;
            return (
              <span
                key={days[0]}
                className="text-muted relative h-3 w-6 shrink-0 text-[10px] leading-none sm:w-3.5"
              >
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
          <div className="text-muted bg-surface sticky left-0 z-1 grid w-5 grid-rows-7 gap-1 text-[10px] leading-none">
            {weekdaysMondayFirst(msg).map((d, i) => (
              <span key={i} className="flex h-6 items-center sm:h-3.5">
                {i % 2 === 0 ? d : ""}
              </span>
            ))}
          </div>
          {weeks.map((days) => (
            <div
              key={days[0]}
              data-scroll-target={days.includes(lastDay) || undefined}
              className="grid grid-rows-7 gap-1"
            >
              {days.map((day) =>
                day < from || day > to ? <span key={day} className="size-6 sm:size-3.5" /> : cell(day),
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Calendario del mes: filas = semanas, columnas lunes a domingo. */
export function MonthGrid({ from, to, cell }: GridProps) {
  const msg = useT().habits;
  const weeks = weekColumns(from, to);

  return (
    <div className="grid grid-cols-7 gap-1.5 sm:inline-grid">
      {weekdaysMondayFirst(msg).map((d, i) => (
        <span key={i} className="text-muted text-center text-xs">
          {d}
        </span>
      ))}
      {weeks
        .flat()
        .map((day) => (day < from || day > to ? <span key={day} className="sm:size-11" /> : cell(day)))}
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
