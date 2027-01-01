import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags, fromIsoDate, monthRange, shiftMonth, toIsoDate, toMonthKey } from "@/lib";
import { db, requireUser } from "@/lib/server";

import {
  bucketByMonth,
  type CategoryTotal,
  type DayCategoryTotal,
  type MonthTypeTotal,
  type TypeTotal,
} from "./domain";
import type { DashboardPeriod } from "./schemas";

export type DashboardRaw = {
  totals: TypeTotal[];
  byCategory: CategoryTotal[];
  /** Meses del periodo más el mes completo anterior a `from` (para comparar el cierre). */
  byMonth: MonthTypeTotal[];
  /** Saldo (ingresos − gastos) anterior a `from`, para el balance acumulado. */
  opening: number;
  /** Mes anterior al de `today`, del día 1 al mismo día del mes: comparación justa del mes en curso. */
  previousToDate: { income: number; expense: number };
};

/** Rango del mes anterior a `today`, del día 1 al mismo día (acotado al fin de ese mes). */
function previousMonthToDate(today: string): { from: string; to: string } {
  const [y, m, d] = today.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 2, 1));
  const last = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
  const to = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last)));
  return { from: first.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export async function getDashboardData(period: Pick<DashboardPeriod, "from" | "to">, today: string) {
  const user = await requireUser();
  return getDashboardDataByUser(user.id, period.from, period.to, today);
}

// Agregaciones con Prisma (groupBy); la combinación (grupos, series, acumulado) en domain.ts.
async function getDashboardDataByUser(
  userId: string,
  from: string,
  to: string,
  today: string,
): Promise<DashboardRaw> {
  "use cache";
  // Depende de movimientos y de nombres/colores/grupos de categorías.
  cacheTag(cacheTags.transactions(userId), cacheTags.categories(userId));
  cacheLife("hours");

  const range = { gte: fromIsoDate(from), lte: fromIsoDate(to) };
  const before = monthRange(`${shiftMonth(toMonthKey(from), -1)}-01`);
  const beforeRange = { gte: fromIsoDate(before.from), lte: fromIsoDate(before.to) };

  const [grouped, byMonthRows, openingRows] = await Promise.all([
    db.transaction.groupBy({
      by: ["categoryId", "type"],
      where: { userId, date: range },
      _sum: { amount: true },
    }),
    db.transaction.groupBy({
      by: ["date", "type"],
      where: { userId, OR: [{ date: range }, { date: beforeRange }] },
      _sum: { amount: true },
    }),
    db.transaction.groupBy({
      by: ["type"],
      where: { userId, date: { lt: range.gte } },
      _sum: { amount: true },
    }),
  ]);
  const prev = previousMonthToDate(today);
  const previousRows = await db.transaction.groupBy({
    by: ["type"],
    where: { userId, date: { gte: fromIsoDate(prev.from), lte: fromIsoDate(prev.to) } },
    _sum: { amount: true },
  });
  const byMonth = bucketByMonth(
    byMonthRows.map((row) => ({ date: row.date, type: row.type, total: Number(row._sum.amount ?? 0) })),
  );

  const categories = await db.category.findMany({
    where: { userId, id: { in: grouped.map((g) => g.categoryId) } },
    select: { id: true, name: true, color: true, groupId: true, group: { select: { name: true } } },
  });

  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const byCategory: CategoryTotal[] = grouped.flatMap((g) => {
    const category = categoryById.get(g.categoryId);
    if (!category) return [];
    return [
      {
        categoryId: category.id,
        name: category.name,
        color: category.color,
        groupId: category.groupId,
        groupName: category.group?.name ?? null,
        type: g.type,
        total: Number(g._sum.amount ?? 0),
      },
    ];
  });

  const totals: TypeTotal[] = (["INCOME", "EXPENSE"] as const).map((type) => ({
    type,
    total: byCategory.filter((c) => c.type === type).reduce((sum, c) => sum + c.total, 0),
  }));

  const opening = openingRows.reduce(
    (sum, row) => sum + (row.type === "INCOME" ? 1 : -1) * Number(row._sum.amount ?? 0),
    0,
  );

  const sumType = (type: TypeTotal["type"]) =>
    Number(previousRows.find((row) => row.type === type)?._sum.amount ?? 0);

  return {
    totals,
    byCategory,
    byMonth,
    opening,
    previousToDate: { income: sumType("INCOME"), expense: sumType("EXPENSE") },
  };
}

/** Gasto por día y categoría entre `from` y `to` (inclusive), para el gráfico diario. */
export async function getDailyExpenses(from: string, to: string) {
  const user = await requireUser();
  return getDailyExpensesByUser(user.id, from, to);
}

async function getDailyExpensesByUser(userId: string, from: string, to: string): Promise<DayCategoryTotal[]> {
  "use cache";
  cacheTag(cacheTags.transactions(userId), cacheTags.categories(userId));
  cacheLife("hours");

  const rows = await db.transaction.groupBy({
    by: ["date", "categoryId"],
    where: { userId, type: "EXPENSE", date: { gte: fromIsoDate(from), lte: fromIsoDate(to) } },
    _sum: { amount: true },
  });

  const categories = await db.category.findMany({
    where: { userId, id: { in: [...new Set(rows.map((r) => r.categoryId))] } },
    select: { id: true, name: true, color: true, groupId: true, group: { select: { name: true } } },
  });
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  return rows.flatMap((row) => {
    const category = categoryById.get(row.categoryId);
    if (!category) return [];
    return [
      {
        date: toIsoDate(row.date),
        categoryId: category.id,
        name: category.name,
        color: category.color,
        groupId: category.groupId,
        groupName: category.group?.name ?? null,
        total: Number(row._sum.amount ?? 0),
      },
    ];
  });
}
