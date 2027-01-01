"use client";

import { Bar, Line } from "react-chartjs-2";

import { baseOptions, ChartCard, LegendItem, useChartPalette } from "@/components/charts";
import { EmptyState } from "@/components/ui";
import { addDays, daysBetween, formatDate, formatDay, useIntlLocale, useT } from "@/lib";

import { completionRate, formatMinutes, minutesPerDay, minutesPerWeek } from "../domain";
import type { HabitDTO } from "../types";

import { ActivityHeatmap } from "./activity-heatmap";

const DAYS = 30;
const WEEKS = 12;

/** Gráficos de la sección Hábitos: minutos por día, por semana y constancia por hábito. */
export function HabitCharts({ habits, today }: { habits: HabitDTO[]; today: string }) {
  const msg = useT().habits.charts;
  const withData = habits.filter((h) => h.checkIns.length > 0);
  if (withData.length === 0) return <EmptyState title={msg.noData} />;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ActivityHeatmap habits={withData} today={today} className="lg:col-span-2" />
      <MinutesPerDayChart habits={withData} today={today} className="lg:col-span-2" />
      <MinutesPerWeekChart habits={withData} today={today} />
      <CompletionChart habits={withData} today={today} />
    </div>
  );
}

type ChartProps = { habits: HabitDTO[]; today: string; className?: string };

function MinutesPerDayChart({ habits, today, className }: ChartProps) {
  const msg = useT().habits.charts;
  const locale = useIntlLocale();
  const p = useChartPalette();
  const base = baseOptions(p);
  const from = addDays(today, -(DAYS - 1));
  const days = daysBetween(from, today);
  const series = habits.map((h) => ({ habit: h, values: minutesPerDay(h.checkIns, from, today) }));
  const totals = days.map((_, i) => series.reduce((sum, s) => sum + s.values[i], 0));

  return (
    <ChartCard
      className={className}
      title={msg.minutesPerDay}
      hint={msg.minutesPerDayHint}
      legend={<Legend habits={habits} />}
      table={{
        headers: [msg.day, ...habits.map((h) => h.name), msg.total],
        rows: days.map((day, i) => [
          formatDate(day, locale),
          ...series.map((s) => formatMinutes(s.values[i])),
          formatMinutes(totals[i]),
        ]),
      }}
    >
      <div className="h-64 sm:h-72">
        <Bar
          role="img"
          aria-label={msg.minutesPerDay}
          data={{
            labels: days.map((day) => formatDay(day, locale)),
            datasets: series.map((s) => ({
              label: s.habit.name,
              data: s.values,
              backgroundColor: s.habit.color,
              hoverBackgroundColor: s.habit.color,
              stack: "minutes",
              borderRadius: 2,
              borderSkipped: "start",
              maxBarThickness: 18,
            })),
          }}
          options={{
            ...base,
            interaction: { mode: "index", intersect: false },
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
                ticks: { color: p.muted, maxTicksLimit: 5, precision: 0 },
              },
            },
            plugins: {
              ...base.plugins,
              tooltip: {
                ...base.plugins.tooltip,
                filter: (item) => Number(item.raw) > 0,
                callbacks: {
                  title: (items) => (items[0] ? formatDate(days[items[0].dataIndex], locale) : ""),
                  label: (item) => ` ${item.dataset.label}: ${formatMinutes(Number(item.raw))}`,
                  footer: (items) =>
                    items[0] ? `${msg.total}: ${formatMinutes(totals[items[0].dataIndex])}` : "",
                },
              },
            },
          }}
        />
      </div>
    </ChartCard>
  );
}

function MinutesPerWeekChart({ habits, today, className }: ChartProps) {
  const msg = useT().habits.charts;
  const locale = useIntlLocale();
  const p = useChartPalette();
  const base = baseOptions(p);
  const all = habits.flatMap((h) => h.checkIns);
  const { weeks, values } = minutesPerWeek(all, today, WEEKS);

  return (
    <ChartCard
      className={className}
      title={msg.minutesPerWeek}
      hint={msg.minutesPerWeekHint}
      table={{
        headers: [msg.week, msg.total],
        rows: weeks.map((w, i) => [formatDate(w, locale), formatMinutes(values[i])]),
      }}
    >
      <div className="h-56 sm:h-64">
        <Line
          role="img"
          aria-label={msg.minutesPerWeek}
          data={{
            labels: weeks.map((w) => formatDay(w, locale)),
            datasets: [
              {
                label: msg.total,
                data: values,
                borderColor: p.line,
                backgroundColor: p.lineFill,
                pointBackgroundColor: p.line,
                fill: true,
                tension: 0.3,
                pointRadius: 3,
              },
            ],
          }}
          options={{
            ...base,
            interaction: { mode: "index", intersect: false },
            scales: {
              x: {
                grid: { display: false },
                border: { color: p.baseline },
                ticks: { color: p.muted, maxRotation: 0, autoSkip: true },
              },
              y: {
                beginAtZero: true,
                grid: { color: p.grid },
                border: { display: false },
                ticks: { color: p.muted, maxTicksLimit: 5, precision: 0 },
              },
            },
            plugins: {
              ...base.plugins,
              tooltip: {
                ...base.plugins.tooltip,
                callbacks: {
                  title: (items) => (items[0] ? formatDate(weeks[items[0].dataIndex], locale) : ""),
                  label: (item) => ` ${formatMinutes(Number(item.raw))}`,
                },
              },
            },
          }}
        />
      </div>
    </ChartCard>
  );
}

function CompletionChart({ habits, today, className }: ChartProps) {
  const msg = useT().habits.charts;
  const p = useChartPalette();
  const base = baseOptions(p);
  const from = addDays(today, -(DAYS - 1));
  const rates = habits.map((h) =>
    Math.round(
      completionRate(
        h.checkIns.map((c) => c.date),
        from,
        today,
        h.scheduleDays,
      ) * 100,
    ),
  );

  return (
    <ChartCard
      className={className}
      title={msg.completionByHabit}
      hint={msg.completionByHabitHint}
      table={{
        headers: [msg.habit, "%"],
        rows: habits.map((h, i) => [h.name, `${rates[i]}%`]),
      }}
    >
      <div style={{ height: Math.max(160, habits.length * 40) }}>
        <Bar
          role="img"
          aria-label={msg.completionByHabit}
          data={{
            labels: habits.map((h) => h.name),
            datasets: [
              {
                label: "%",
                data: rates,
                backgroundColor: habits.map((h) => h.color),
                hoverBackgroundColor: habits.map((h) => h.color),
                borderRadius: 4,
                maxBarThickness: 22,
              },
            ],
          }}
          options={{
            ...base,
            indexAxis: "y",
            scales: {
              x: {
                min: 0,
                max: 100,
                grid: { color: p.grid },
                border: { display: false },
                ticks: { color: p.muted, stepSize: 25, callback: (v) => `${v}%` },
              },
              y: {
                grid: { display: false },
                border: { color: p.baseline },
                ticks: { color: p.text },
              },
            },
            plugins: {
              ...base.plugins,
              tooltip: {
                ...base.plugins.tooltip,
                callbacks: { label: (item) => ` ${item.raw}%` },
              },
            },
          }}
        />
      </div>
    </ChartCard>
  );
}

function Legend({ habits }: { habits: HabitDTO[] }) {
  return (
    <div className="flex max-w-md flex-wrap gap-x-3 gap-y-1">
      {habits.map((h) => (
        <LegendItem key={h.id} color={h.color} label={h.name} />
      ))}
    </div>
  );
}
