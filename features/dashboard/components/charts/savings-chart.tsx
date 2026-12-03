"use client";

import { Bar } from "react-chartjs-2";

import { formatMoney, formatMoneyCompact, formatMonth, t } from "@/lib";

import type { MonthPoint } from "../../domain";

import { ChartCard, LegendItem } from "./chart-card";
import { baseOptions, useChartPalette } from "./theme";

const pct = (value: number) =>
  new Intl.NumberFormat("es-CO", { style: "percent", maximumFractionDigits: 0 }).format(value);

/** Ahorro neto por mes: azul si ahorraste, rojo si gastaste más de lo que entró. */
export function SavingsChart({ series }: { series: MonthPoint[] }) {
  const p = useChartPalette();
  const base = baseOptions(p);
  const rate = (s: MonthPoint) => (s.income > 0 ? pct(s.balance / s.income) : "—");

  return (
    <ChartCard
      title={t.dashboard.charts.savingsByMonth}
      hint={t.dashboard.charts.savingsByMonthHint}
      legend={
        <div className="flex gap-3">
          <LegendItem color={p.income} label={t.dashboard.close.saved} />
          <LegendItem color={p.negative} label={t.dashboard.close.overspent} />
        </div>
      }
      table={{
        headers: [t.dashboard.month, t.dashboard.savings, t.dashboard.savingsRate],
        rows: series.map((s) => [formatMonth(s.month), formatMoney(s.balance), rate(s)]),
      }}
    >
      <div className="h-64 sm:h-72">
        <Bar
          role="img"
          aria-label={t.dashboard.charts.savingsByMonth}
          data={{
            labels: series.map((s) => formatMonth(s.month, { short: true })),
            datasets: [
              {
                label: t.dashboard.savings,
                data: series.map((s) => s.balance),
                backgroundColor: series.map((s) => (s.balance >= 0 ? p.income : p.negative)),
                hoverBackgroundColor: series.map((s) => (s.balance >= 0 ? p.income : p.negative)),
                borderRadius: 4,
                borderSkipped: "start",
                maxBarThickness: 36,
              },
            ],
          }}
          options={{
            ...base,
            scales: {
              x: { grid: { display: false }, border: { display: false }, ticks: { color: p.muted } },
              y: {
                grid: {
                  // La línea de 0 es la referencia: más marcada que el resto.
                  color: (ctx) => (ctx.tick.value === 0 ? p.baseline : p.grid),
                  lineWidth: (ctx) => (ctx.tick.value === 0 ? 1.5 : 1),
                },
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
                  label: (item) => {
                    const s = series[item.dataIndex];
                    const verb = s.balance >= 0 ? t.dashboard.close.saved : t.dashboard.close.overspent;
                    return ` ${verb}: ${formatMoney(Math.abs(s.balance))}`;
                  },
                  footer: (items) => `${t.dashboard.savingsRate}: ${rate(series[items[0].dataIndex])}`,
                },
              },
            },
          }}
        />
      </div>
    </ChartCard>
  );
}
