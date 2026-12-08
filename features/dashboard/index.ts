// API pública client-safe de la feature. Las queries (server-only) están en ./server.
export {
  BalanceChart,
  ChartBoard,
  DailyExpenseChart,
  ExpenseBreakdownChart,
  IncomeExpenseChart,
  KpiCards,
  MonthCloseCard,
  PeriodFilter,
  SavingsChart,
} from "./components";
export {
  breakdown,
  cumulativeBalance,
  dailyBreakdown,
  foldSlices,
  monthClose,
  monthlySeries,
  summarize,
  UNGROUPED_KEY,
} from "./domain";
export type {
  CategoryTotal,
  DailyBreakdown,
  DailySeries,
  DayCategoryTotal,
  MonthClose,
  MonthPoint,
  MonthTypeTotal,
  Slice,
  Totals,
  TypeTotal,
} from "./domain";
export type { BoardItem } from "./components";
export { CHART_IDS, DEFAULT_CHART_ORDER } from "./layout";
export type { ChartId } from "./layout";
export { DEFAULT_MONTHS, MONTH_PRESETS, parseDashboardPeriod } from "./schemas";
export type { DashboardPeriod } from "./schemas";
