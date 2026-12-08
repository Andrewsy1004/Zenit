"use client";

import type { TooltipItem, TooltipModel } from "chart.js";
import { useRouter } from "next/navigation";
import { Bar } from "react-chartjs-2";

import { formatDate, formatDay, formatMoney, formatMoneyCompact, t } from "@/lib";

import type { DailyBreakdown } from "../../domain";

import { ChartCard, LegendItem } from "./chart-card";
import { baseOptions, useChartPalette } from "./theme";

/** Barras apiladas por día y categoría. Clic en un día: abre sus movimientos. */
export function DailyExpenseChart({ data }: { data: DailyBreakdown }) {
  const p = useChartPalette();
  const router = useRouter();
  const base = baseOptions(p);
  const { days, series, totals } = data;

  // Un día sin gasto deja `items` vacío (el filtro quita las series en 0): el índice sale del elemento activo.
  const hoveredDay = (tooltip: TooltipModel<"bar">, items: TooltipItem<"bar">[]) =>
    items[0]?.dataIndex ?? tooltip.chart.tooltip?.getActiveElements()[0]?.index ?? 0;

  const topCategory = (i: number) => {
    let best: (typeof series)[number] | null = null;
    for (const s of series) if (s.values[i] > 0 && (!best || s.values[i] > best.values[i])) best = s;
    return best?.label ?? "—";
  };

  return (
    <ChartCard
      title={t.dashboard.charts.dailyExpense}
      hint={t.dashboard.charts.dailyExpenseHint}
      legend={
        <div className="flex max-w-md flex-wrap gap-x-3 gap-y-1">
          {series.map((s) => (
            <LegendItem key={s.key} color={s.color} label={s.label} />
          ))}
        </div>
      }
      table={{
        headers: [t.dashboard.charts.day, t.dashboard.charts.total, t.dashboard.charts.topCategory],
        rows: days.map((day, i) => [formatDate(day), formatMoney(totals[i]), topCategory(i)]),
      }}
    >
      <div className="h-64 sm:h-72">
        <Bar
          role="img"
          aria-label={t.dashboard.charts.dailyExpense}
          data={{
            labels: days.map((day) => formatDay(day)),
            datasets: series.map((s) => ({
              label: s.label,
              data: s.values,
              backgroundColor: s.color,
              hoverBackgroundColor: s.color,
              stack: "expense",
              borderRadius: 2,
              borderSkipped: "start",
              maxBarThickness: 18,
            })),
          }}
          options={{
            ...base,
            interaction: { mode: "index", intersect: false },
            onHover: (event, elements) => {
              const target = event.native?.target as HTMLElement | undefined;
              if (target) target.style.cursor = elements.length ? "pointer" : "default";
            },
            onClick: (_event, elements) => {
              const day = elements[0] && days[elements[0].index];
              if (day) router.push(`/movimientos?from=${day}&to=${day}`);
            },
            scales: {
              x: {
                stacked: true,
                grid: { display: false },
                border: { color: p.baseline },
                ticks: { color: p.muted, maxTicksLimit: 10, maxRotation: 0 },
              },
              y: {
                stacked: true,
                beginAtZero: true,
                grid: { color: p.grid },
                border: { display: false },
                ticks: { color: p.muted, maxTicksLimit: 5, callback: (v) => formatMoneyCompact(Number(v)) },
              },
            },
            plugins: {
              ...base.plugins,
              tooltip: {
                ...base.plugins.tooltip,
                filter: (item) => Number(item.raw) > 0,
                itemSort: (a, b) => Number(b.raw) - Number(a.raw),
                callbacks: {
                  title(items) {
                    return formatDate(days[hoveredDay(this, items)]);
                  },
                  label: (item) => ` ${item.dataset.label}: ${formatMoney(Number(item.raw))}`,
                  footer(items) {
                    return `${t.dashboard.charts.total}: ${formatMoney(totals[hoveredDay(this, items)])}`;
                  },
                },
              },
            },
          }}
        />
      </div>
    </ChartCard>
  );
}
