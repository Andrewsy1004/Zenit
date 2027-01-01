import { io } from "next/cache";
import { Suspense } from "react";

import { EmptyState, Skeleton } from "@/components/ui";
import {
  BalanceChart,
  type BoardItem,
  breakdown,
  ChartBoard,
  cumulativeBalance,
  dailyBreakdown,
  DailyExpenseChart,
  ExpenseBreakdownChart,
  foldSlices,
  IncomeExpenseChart,
  KpiCards,
  monthClose,
  MonthCloseCard,
  monthlySeries,
  parseDashboardPeriod,
  PeriodFilter,
  SavingsChart,
  summarize,
} from "@/features/dashboard";
import { getDailyExpenses, getDashboardData } from "@/features/dashboard/server";
import {
  addDays,
  daysBetween,
  formatMonth,
  fromIsoDate,
  monthsBetween,
  shiftMonth,
  todayIso,
  toMonthKey,
} from "@/lib";
import { getIntlLocale, getT } from "@/lib/server";

/** Máximo de porciones en la dona (y de series en el gráfico diario); el resto se junta en "Otros". */
const MAX_SLICES = 7;
/** Días del gráfico de gasto diario, terminando hoy o al cierre del periodo (con un mes elegido: todo el mes). */
const DAILY_WINDOW = 30;

export default async function DashboardPage({ searchParams }: PageProps<"/[lang]/resumen">) {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t.dashboard.title}</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/[lang]/resumen">, "searchParams">) {
  const params = await searchParams;
  // Cache Components: `io()` marca que la hora actual se lee por request (no en el static shell).
  await io();
  const today = todayIso();
  const currentMonth = toMonthKey(today);
  const period = parseDashboardPeriod(params, fromIsoDate(today));
  const dailyEnd = period.month || period.to < today ? period.to : today;
  const dailyStart = period.month ? period.from : addDays(dailyEnd, -(DAILY_WINDOW - 1));
  const [data, dailyRows, t, locale] = await Promise.all([
    getDashboardData(period, today),
    getDailyExpenses(dailyStart, dailyEnd),
    getT(),
    getIntlLocale(),
  ]);

  const totals = summarize(data.totals);
  const months = monthsBetween(period.from, period.to);
  const series = monthlySeries(months, data.byMonth);
  // El cierre se compara con el mes anterior, que puede quedar fuera del periodo.
  const closeSeries = monthlySeries([shiftMonth(months[0], -1), ...months], data.byMonth);
  const close = monthClose(closeSeries, today, data.previousToDate);

  if (totals.income === 0 && totals.expense === 0) {
    return (
      <>
        <PeriodFilter period={period} currentMonth={currentMonth} />
        <KpiCards totals={totals} />
        <EmptyState title={t.dashboard.empty} description={t.transactions.emptyAction} />
      </>
    );
  }

  const expenses = foldSlices(
    breakdown(data.byCategory, { type: "EXPENSE", by: period.by, ungroupedLabel: t.categories.noGroup }),
    MAX_SLICES,
    t.dashboard.other,
  );

  const daily = dailyBreakdown(daysBetween(dailyStart, dailyEnd), dailyRows, {
    by: period.by,
    ungroupedLabel: t.categories.noGroup,
    maxSeries: MAX_SLICES,
    otherLabel: t.dashboard.other,
  });
  const hasDaily = daily.totals.some((total) => total > 0);
  const dailyHint = period.month
    ? t.dashboard.charts.dailyExpenseMonthHint(formatMonth(period.month, {}, locale))
    : t.dashboard.charts.dailyExpenseHint;
  const breakdownTitle = `${t.dashboard.charts.expenseBreakdown} · ${period.by === "group" ? t.dashboard.byGroup : t.dashboard.byCategory}`;

  // Con un solo mes, ahorro por mes y balance acumulado serían un único punto: se omiten.
  const charts: BoardItem[] = [
    ...(hasDaily
      ? [
          {
            id: "daily" as const,
            title: t.dashboard.charts.dailyExpense,
            wide: true,
            node: <DailyExpenseChart key={period.by} data={daily} hint={dailyHint} />,
          },
        ]
      : []),
    {
      id: "incomeExpense",
      title: t.dashboard.charts.incomeVsExpense,
      node: <IncomeExpenseChart series={series} />,
    },
    ...(period.month
      ? []
      : [
          {
            id: "savings" as const,
            title: t.dashboard.charts.savingsByMonth,
            node: <SavingsChart series={series} />,
          },
        ]),
    {
      id: "breakdown",
      title: breakdownTitle,
      node: <ExpenseBreakdownChart key={period.by} slices={expenses} title={breakdownTitle} />,
    },
    ...(period.month
      ? []
      : [
          {
            id: "balance" as const,
            title: t.dashboard.charts.cumulativeBalance,
            node: <BalanceChart points={cumulativeBalance(series, data.opening)} />,
          },
        ]),
  ];

  return (
    <>
      <PeriodFilter period={period} currentMonth={currentMonth} />
      {close && <MonthCloseCard close={close} />}
      <KpiCards totals={totals} />
      <ChartBoard items={charts} />
    </>
  );
}

async function DashboardSkeleton() {
  const t = await getT();
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="h-9 w-full max-w-80" />
      <Skeleton className="h-52" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-80" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
