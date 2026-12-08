// Dominio puro del dashboard (principio 6): sin Next ni Prisma, cubierto con Vitest.
import type { TransactionType } from "@/lib";

export type Totals = { income: number; expense: number; balance: number };

export type TypeTotal = { type: TransactionType; total: number };

export type CategoryTotal = {
  categoryId: string;
  name: string;
  color: string;
  groupId: string | null;
  groupName: string | null;
  type: TransactionType;
  total: number;
};

export type MonthTypeTotal = { month: string; type: TransactionType; total: number };

/** Agrupa filas por día y tipo en totales por mes (YYYY-MM) y tipo, ordenados por mes. */
export function bucketByMonth(
  rows: { date: Date; type: TransactionType; total: number }[],
): MonthTypeTotal[] {
  const totals = new Map<string, MonthTypeTotal>();
  for (const row of rows) {
    const month = row.date.toISOString().slice(0, 7);
    const key = `${month}|${row.type}`;
    const entry = totals.get(key);
    if (entry) entry.total += row.total;
    else totals.set(key, { month, type: row.type, total: row.total });
  }
  return [...totals.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export type Slice = { key: string; label: string; color: string; total: number };

export type MonthPoint = { month: string; income: number; expense: number; balance: number };

export const UNGROUPED_KEY = "__none__";
const UNGROUPED_COLOR = "#94a3b8";

/** Balance = ingresos − gastos. Montos siempre positivos; el signo lo da el tipo. */
export function summarize(rows: TypeTotal[]): Totals {
  let income = 0;
  let expense = 0;
  for (const row of rows) {
    if (row.type === "INCOME") income += row.total;
    else expense += row.total;
  }
  return { income, expense, balance: income - expense };
}

type CategoryRef = Pick<CategoryTotal, "categoryId" | "name" | "color" | "groupId" | "groupName">;

/** Clave, etiqueta y color de una categoría al agrupar por categoría o por grupo. */
function seriesIdentity(
  row: CategoryRef,
  by: "category" | "group",
  ungroupedLabel: string,
): { key: string; label: string; color: string } {
  if (by === "category") return { key: row.categoryId, label: row.name, color: row.color };
  return {
    key: row.groupId ?? UNGROUPED_KEY,
    label: row.groupName ?? ungroupedLabel,
    // Un grupo toma el color de su primera categoría; "sin grupo" usa gris.
    color: row.groupId ? row.color : UNGROUPED_COLOR,
  };
}

/** Totales de un tipo por categoría o por grupo, de mayor a menor. */
export function breakdown(
  rows: CategoryTotal[],
  options: { type: TransactionType; by: "category" | "group"; ungroupedLabel: string },
): Slice[] {
  const slices = new Map<string, Slice>();
  for (const row of rows) {
    if (row.type !== options.type) continue;
    const identity = seriesIdentity(row, options.by, options.ungroupedLabel);
    const existing = slices.get(identity.key);
    if (existing) existing.total += row.total;
    else slices.set(identity.key, { ...identity, total: row.total });
  }
  return [...slices.values()].sort((a, b) => b.total - a.total);
}

/** Gasto de un día en una categoría (`date` en YYYY-MM-DD). */
export type DayCategoryTotal = CategoryRef & { date: string; total: number };

export type DailySeries = { key: string; label: string; color: string; values: number[] };

export type DailyBreakdown = {
  days: string[];
  /** Una serie por categoría o grupo, de mayor a menor gasto en la ventana; el resto en "Otros". */
  series: DailySeries[];
  /** Gasto total de cada día (mismo índice que `days`). */
  totals: number[];
};

/** Gasto por día apilado por categoría o grupo. Los días sin gasto quedan en 0. */
export function dailyBreakdown(
  days: string[],
  rows: DayCategoryTotal[],
  options: { by: "category" | "group"; ungroupedLabel: string; maxSeries: number; otherLabel: string },
): DailyBreakdown {
  const index = new Map(days.map((day, i) => [day, i]));
  const all = new Map<string, DailySeries & { total: number }>();
  for (const row of rows) {
    const i = index.get(row.date);
    if (i === undefined) continue;
    const identity = seriesIdentity(row, options.by, options.ungroupedLabel);
    let entry = all.get(identity.key);
    if (!entry) {
      entry = { ...identity, values: days.map(() => 0), total: 0 };
      all.set(identity.key, entry);
    }
    entry.values[i] += row.total;
    entry.total += row.total;
  }

  const ranked = [...all.values()].sort((a, b) => b.total - a.total);
  let series: DailySeries[] = ranked;
  if (ranked.length > options.maxSeries) {
    const rest = ranked.slice(options.maxSeries - 1);
    series = [
      ...ranked.slice(0, options.maxSeries - 1),
      {
        key: "__other__",
        label: options.otherLabel,
        color: UNGROUPED_COLOR,
        values: days.map((_, i) => rest.reduce((sum, s) => sum + s.values[i], 0)),
      },
    ];
  }
  series = series.map(({ key, label, color, values }) => ({ key, label, color, values }));

  const totals = days.map((_, i) => series.reduce((sum, s) => sum + s.values[i], 0));
  return { days, series, totals };
}

/** Ingresos vs gastos por mes, rellenando con 0 los meses sin movimientos. */
export function monthlySeries(months: string[], rows: MonthTypeTotal[]): MonthPoint[] {
  const byMonth = new Map(months.map((month) => [month, { month, income: 0, expense: 0, balance: 0 }]));
  for (const row of rows) {
    const point = byMonth.get(row.month);
    if (!point) continue;
    if (row.type === "INCOME") point.income += row.total;
    else point.expense += row.total;
  }
  return [...byMonth.values()].map((p) => ({ ...p, balance: p.income - p.expense }));
}

/** Balance acumulado al cierre de cada mes, partiendo del saldo previo al periodo. */
export function cumulativeBalance(series: MonthPoint[], opening = 0): { month: string; balance: number }[] {
  let running = opening;
  return series.map((point) => {
    running += point.balance;
    return { month: point.month, balance: running };
  });
}

export type MonthClose = {
  month: string;
  /** true si `month` es el mes en curso (aún no termina). */
  isCurrent: boolean;
  income: number;
  expense: number;
  /** Ingresos − gastos. Negativo = gastaste más de lo que entró. */
  savings: number;
  /** Ahorro / ingresos (0–1). `null` si no hubo ingresos. */
  savingsRate: number | null;
  daysElapsed: number;
  daysInMonth: number;
  /** Solo mes en curso: gasto proyectado al cierre (ver `monthClose`). */
  projectedExpense: number | null;
  /** Solo mes en curso: ahorro proyectado al cierre. */
  projectedSavings: number | null;
  previous: { month: string; income: number; expense: number; savings: number } | null;
  /** Variación del gasto frente al mes anterior (0.12 = +12 %). `null` sin base. */
  expenseChange: number | null;
};

/**
 * Cómo cierra el mes: el mes de `today` si está en la serie; si no, el último mes del periodo.
 * La comparación con el mes anterior usa el mismo número de días para no castigar un mes a medias.
 */
export function monthClose(
  series: MonthPoint[],
  today: string,
  previousToDate?: { income: number; expense: number } | null,
): MonthClose | null {
  if (series.length === 0) return null;
  const todayMonth = today.slice(0, 7);
  const index = series.findIndex((p) => p.month === todayMonth);
  const i = index === -1 ? series.length - 1 : index;
  const point = series[i];
  const isCurrent = point.month === todayMonth;

  const [y, m] = point.month.split("-").map(Number);
  const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const daysElapsed = isCurrent ? Number(today.slice(8, 10)) : totalDays;

  const prevPoint = i > 0 ? series[i - 1] : null;

  // Proyección: lo registrado hasta hoy + lo que entró/salió el mes anterior desde este mismo día
  // hasta su cierre. Así los gastos fijos de inicio de mes (arriendo) no se extrapolan como si se
  // repitieran cada día. Sin datos del mes anterior, se usa el ritmo diario actual.
  let projectedExpense: number | null = null;
  let projectedIncome: number | null = null;
  if (isCurrent) {
    if (prevPoint && previousToDate) {
      projectedExpense = point.expense + Math.max(prevPoint.expense - previousToDate.expense, 0);
      projectedIncome = point.income + Math.max(prevPoint.income - previousToDate.income, 0);
    } else {
      projectedExpense = Math.round((point.expense / daysElapsed) * totalDays);
      projectedIncome = point.income;
    }
  }

  // Mes en curso: comparar contra el mes anterior a la misma fecha, si se tiene; si no, contra el total.
  const comparable = isCurrent && previousToDate ? previousToDate : prevPoint;
  const expenseChange =
    comparable && comparable.expense > 0 ? (point.expense - comparable.expense) / comparable.expense : null;

  return {
    month: point.month,
    isCurrent,
    income: point.income,
    expense: point.expense,
    savings: point.balance,
    savingsRate: point.income > 0 ? point.balance / point.income : null,
    daysElapsed,
    daysInMonth: totalDays,
    projectedExpense,
    projectedSavings:
      projectedExpense === null || projectedIncome === null ? null : projectedIncome - projectedExpense,
    previous: prevPoint
      ? {
          month: prevPoint.month,
          income: prevPoint.income,
          expense: prevPoint.expense,
          savings: prevPoint.balance,
        }
      : null,
    expenseChange,
  };
}

/** Deja las `max − 1` porciones mayores y junta el resto en "Otros". */
export function foldSlices(slices: Slice[], max: number, otherLabel: string): Slice[] {
  if (slices.length <= max) return slices;
  const head = slices.slice(0, max - 1);
  const rest = slices.slice(max - 1);
  return [
    ...head,
    { key: "__other__", label: otherLabel, color: "#94a3b8", total: rest.reduce((s, x) => s + x.total, 0) },
  ];
}
