"use client";

import { Line } from "react-chartjs-2";

import { baseOptions, ChartCard, useChartPalette } from "@/components/charts";
import { formatMoney, formatMoneyCompact, formatMonth, useIntlLocale, useT } from "@/lib";

/** Línea del saldo acumulado al cierre de cada mes, con crosshair por mes. */
export function BalanceChart({ points }: { points: { month: string; balance: number }[] }) {
  const t = useT();
  const locale = useIntlLocale();
  const p = useChartPalette();
  const base = baseOptions(p);

  return (
    <ChartCard
      title={t.dashboard.charts.cumulativeBalance}
      hint={t.dashboard.charts.cumulativeBalanceHint}
      table={{
        headers: [t.dashboard.month, t.dashboard.balance],
        rows: points.map((pt) => [formatMonth(pt.month, {}, locale), formatMoney(pt.balance)]),
      }}
    >
      <div className="h-64 sm:h-72">
        <Line
          role="img"
          aria-label={t.dashboard.charts.cumulativeBalance}
          data={{
            labels: points.map((pt) => formatMonth(pt.month, { short: true }, locale)),
            datasets: [
              {
                label: t.dashboard.balance,
                data: points.map((pt) => pt.balance),
                borderColor: p.line,
                backgroundColor: p.lineFill,
                fill: "origin",
                borderWidth: 2,
                tension: 0.3,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: p.line,
                pointBorderColor: p.surface,
                pointBorderWidth: 2,
              },
            ],
          }}
          options={{
            ...base,
            interaction: { mode: "index", intersect: false },
            scales: {
              x: { grid: { display: false }, border: { color: p.baseline }, ticks: { color: p.muted } },
              y: {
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
                  title: (items) => formatMonth(points[items[0].dataIndex].month, {}, locale),
                  label: (item) => ` ${t.dashboard.balance}: ${formatMoney(Number(item.raw))}`,
                  footer: (items) => {
                    const i = items[0].dataIndex;
                    if (i === 0) return "";
                    const diff = points[i].balance - points[i - 1].balance;
                    const prev = formatMonth(points[i - 1].month, {}, locale);
                    return `${diff >= 0 ? "+" : "−"}${formatMoney(Math.abs(diff))} ${t.dashboard.close.vsPrevious(prev)}`;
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
