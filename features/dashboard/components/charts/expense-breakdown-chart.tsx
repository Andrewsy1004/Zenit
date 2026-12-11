"use client";

import type { Chart } from "chart.js";
import { useRef, useState } from "react";
import { Doughnut } from "react-chartjs-2";

import { baseOptions, ChartCard, useChartPalette } from "@/components/charts";
import { cn, formatMoney, useIntlLocale, useT } from "@/lib";

import type { Slice } from "../../domain";

/**
 * Dona de gastos. Los colores son los de cada categoría/grupo (siguen a la entidad).
 * La leyenda es una lista HTML con monto y %; clic en una fila la oculta/muestra.
 */
export function ExpenseBreakdownChart({ slices, title }: { slices: Slice[]; title: string }) {
  const t = useT();
  const locale = useIntlLocale();
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const pct = (value: number) => percent.format(value);
  const p = useChartPalette();
  const base = baseOptions(p);
  const chartRef = useRef<Chart<"doughnut"> | null>(null);
  const [hidden, setHidden] = useState<Set<number>>(new Set());
  const [active, setActive] = useState<number | null>(null);

  const visibleTotal = slices.reduce((sum, s, i) => (hidden.has(i) ? sum : sum + s.total), 0);
  const centerIndex = active !== null && !hidden.has(active) ? active : null;

  function toggle(index: number) {
    const chart = chartRef.current;
    if (!chart) return;
    chart.toggleDataVisibility(index);
    chart.update();
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function highlight(index: number | null) {
    setActive(index);
    const chart = chartRef.current;
    if (!chart) return;
    chart.setActiveElements(index === null || hidden.has(index) ? [] : [{ datasetIndex: 0, index }]);
    chart.update();
  }

  return (
    <ChartCard
      title={title}
      table={{
        headers: [t.categories.name, t.dashboard.charts.total, t.dashboard.charts.share],
        rows: slices.map((s) => [
          s.label,
          formatMoney(s.total),
          pct(visibleTotal ? s.total / visibleTotal : 0),
        ]),
      }}
    >
      <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,220px)_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-[220px]">
          <Doughnut
            ref={chartRef}
            role="img"
            aria-label={title}
            data={{
              labels: slices.map((s) => s.label),
              datasets: [
                {
                  data: slices.map((s) => s.total),
                  backgroundColor: slices.map((s) => s.color),
                  hoverBackgroundColor: slices.map((s) => s.color),
                  borderColor: p.surface,
                  borderWidth: 2,
                  hoverOffset: 8,
                  borderRadius: 4,
                },
              ],
            }}
            options={{
              ...base,
              cutout: "68%",
              layout: { padding: 8 },
              onHover: (_e, elements) => setActive(elements[0]?.index ?? null),
              plugins: {
                ...base.plugins,
                tooltip: {
                  ...base.plugins.tooltip,
                  callbacks: {
                    label: (item) =>
                      ` ${formatMoney(Number(item.raw))} · ${pct(visibleTotal ? Number(item.raw) / visibleTotal : 0)}`,
                  },
                },
              },
            }}
          />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            <span className="text-muted line-clamp-1 text-xs">
              {centerIndex !== null ? slices[centerIndex].label : t.dashboard.charts.total}
            </span>
            <span className="text-base font-semibold tabular-nums">
              {formatMoney(centerIndex !== null ? slices[centerIndex].total : visibleTotal)}
            </span>
            {centerIndex !== null && (
              <span className="text-muted text-xs">{pct(slices[centerIndex].total / visibleTotal)}</span>
            )}
          </div>
        </div>
        <ul className="flex flex-col gap-1 text-sm" onMouseLeave={() => highlight(null)}>
          {slices.map((slice, index) => {
            const isHidden = hidden.has(index);
            const share = visibleTotal && !isHidden ? slice.total / visibleTotal : 0;
            return (
              <li key={slice.key}>
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  onMouseEnter={() => highlight(index)}
                  onFocus={() => highlight(index)}
                  onBlur={() => highlight(null)}
                  aria-pressed={!isHidden}
                  className={cn(
                    "grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-2 rounded-md px-2 py-1.5 text-left",
                    "hover:bg-background focus-visible:outline-ring focus-visible:outline-2",
                    isHidden && "opacity-40",
                  )}
                >
                  <span
                    aria-hidden
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className={cn("truncate", isHidden && "line-through")}>{slice.label}</span>
                  <span className="tabular-nums">{formatMoney(slice.total)}</span>
                  <span />
                  {/* Barra de proporción: lectura rápida sin depender del ángulo de la dona. */}
                  <span className="bg-border mt-1 h-1 overflow-hidden rounded-full">
                    <span
                      className="block h-full rounded-full transition-[width]"
                      style={{ width: `${share * 100}%`, backgroundColor: slice.color }}
                    />
                  </span>
                  <span className="text-muted text-right text-xs tabular-nums">
                    {isHidden ? "—" : pct(share)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </ChartCard>
  );
}
