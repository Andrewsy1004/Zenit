"use client";

import { useRouter } from "next/navigation";
import { Bar } from "react-chartjs-2";

import { formatMoney, formatMoneyCompact, formatMonth, t } from "@/lib";

import type { MonthPoint } from "../../domain";

import { ChartCard, LegendItem } from "./chart-card";
import { baseOptions, useChartPalette } from "./theme";

const monthEnd = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return `${month}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
};

/** Barras agrupadas por mes. Clic en un mes: abre sus movimientos filtrados. */
export function IncomeExpenseChart({ series }: { series: MonthPoint[] }) {
  const p = useChartPalette();
  const router = useRouter();
  const base = baseOptions(p);

  return (
    <ChartCard
      title={t.dashboard.charts.incomeVsExpense}
      hint={t.dashboard.charts.incomeVsExpenseHint}
      legend={
        <div className="flex gap-3">
          <LegendItem color={p.income} label={t.dashboard.income} />
          <LegendItem color={p.expense} label={t.dashboard.expense} />
        </div>
      }
      table={{
        headers: [t.dashboard.month, t.dashboard.income, t.dashboard.expense, t.dashboard.savings],
        rows: series.map((s) => [
          formatMonth(s.month),
          formatMoney(s.income),
          formatMoney(s.expense),
          formatMoney(s.balance),
        ]),
      }}
    >
      <div className="h-64 sm:h-72">
        <Bar
          role="img"
          aria-label={t.dashboard.charts.incomeVsExpense}
          data={{
            labels: series.map((s) => formatMonth(s.month, { short: true })),
            datasets: [
              {
                label: t.dashboard.income,
                data: series.map((s) => s.income),
                backgroundColor: p.income,
                hoverBackgroundColor: p.income,
                borderRadius: 4,
                borderSkipped: "start",
                maxBarThickness: 28,
              },
              {
                label: t.dashboard.expense,
                data: series.map((s) => s.expense),
                backgroundColor: p.expense,
                hoverBackgroundColor: p.expense,
                borderRadius: 4,
                borderSkipped: "start",
                maxBarThickness: 28,
              },
            ],
          }}
          options={{
            ...base,
            interaction: { mode: "index", intersect: false },
            onHover: (event, elements) => {
              const target = event.native?.target as HTMLElement | undefined;
              if (target) target.style.cursor = elements.length ? "pointer" : "default";
            },
            onClick: (_event, elements) => {
              const point = elements[0] && series[elements[0].index];
              if (point) router.push(`/movimientos?from=${point.month}-01&to=${monthEnd(point.month)}`);
            },
            scales: {
              x: { grid: { display: false }, border: { color: p.baseline }, ticks: { color: p.muted } },
              y: {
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
                callbacks: {
                  title: (items) => formatMonth(series[items[0].dataIndex].month),
                  label: (item) => ` ${item.dataset.label}: ${formatMoney(Number(item.raw))}`,
                  footer: (items) => {
                    const s = series[items[0].dataIndex];
                    const sign = s.balance >= 0 ? t.dashboard.close.saved : t.dashboard.close.overspent;
                    return `${sign}: ${formatMoney(Math.abs(s.balance))}`;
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
