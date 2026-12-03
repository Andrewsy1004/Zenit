import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags, toMonthKey } from "@/lib";
import { mockDb, requireUser } from "@/lib/server";
// BASE DE DATOS: descomentar al conectar Neon (y borrar `mockDb` y `toMonthKey` de los imports de arriba).
// import { fromIsoDate, type TransactionType } from "@/lib";
// import { db } from "@/lib/server";

import type { CategoryTotal, MonthTypeTotal, TypeTotal } from "./domain";
import type { DashboardPeriod } from "./schemas";

export type DashboardRaw = {
  totals: TypeTotal[];
  byCategory: CategoryTotal[];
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

// Agregaciones en SQL; la combinación (grupos, series, acumulado) en domain.ts.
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

  // MODO DEMO: mismas agregaciones, calculadas en memoria.
  const own = mockDb.transactions.filter((tx) => tx.userId === userId);
  const inRange = own.filter((tx) => tx.date >= from && tx.date <= to);

  const sumBy = <K extends string>(rows: typeof own, key: (tx: (typeof own)[number]) => K) => {
    const map = new Map<K, number>();
    for (const tx of rows) map.set(key(tx), (map.get(key(tx)) ?? 0) + tx.amount);
    return map;
  };

  const grouped = [...sumBy(inRange, (tx) => `${tx.categoryId}|${tx.type}`)].map(([key, total]) => {
    const [categoryId, type] = key.split("|") as [string, TypeTotal["type"]];
    return { categoryId, type, _sum: { amount: total } };
  });
  const byMonth: MonthTypeTotal[] = [...sumBy(inRange, (tx) => `${toMonthKey(tx.date)}|${tx.type}`)]
    .map(([key, total]) => {
      const [month, type] = key.split("|") as [string, TypeTotal["type"]];
      return { month, type, total };
    })
    .sort((a, b) => a.month.localeCompare(b.month));
  const openingRows = [...sumBy(own.filter((tx) => tx.date < from), (tx) => tx.type)].map(([type, total]) => ({
    type,
    _sum: { amount: total },
  }));
  const prev = previousMonthToDate(today);
  const previousRows = [
    ...sumBy(
      own.filter((tx) => tx.date >= prev.from && tx.date <= prev.to),
      (tx) => tx.type,
    ),
  ].map(([type, total]) => ({ type, _sum: { amount: total } }));
  const groupNames = new Map(mockDb.groups.map((g) => [g.id, g.name]));
  const categories = mockDb.categories
    .filter((c) => c.userId === userId)
    .map((c) => ({ ...c, group: c.groupId ? { name: groupNames.get(c.groupId) ?? "" } : null }));

  // BASE DE DATOS:
  // const range = { gte: fromIsoDate(from), lte: fromIsoDate(to) };
  //
  // const [grouped, byMonthRows, openingRows] = await Promise.all([
  //   db.transaction.groupBy({
  //     by: ["categoryId", "type"],
  //     where: { userId, date: range },
  //     _sum: { amount: true },
  //   }),
  //   db.$queryRaw<{ month: string; type: TransactionType; total: bigint }[]>`
  //     SELECT to_char(date_trunc('month', "date"), 'YYYY-MM') AS month,
  //            "type"::text AS type,
  //            SUM("amount")::bigint AS total
  //     FROM "Transaction"
  //     WHERE "userId" = ${userId} AND "date" BETWEEN ${range.gte} AND ${range.lte}
  //     GROUP BY 1, 2
  //     ORDER BY 1`,
  //   db.transaction.groupBy({
  //     by: ["type"],
  //     where: { userId, date: { lt: range.gte } },
  //     _sum: { amount: true },
  //   }),
  // ]);
  // const prev = previousMonthToDate(today);
  // const previousRows = await db.transaction.groupBy({
  //   by: ["type"],
  //   where: { userId, date: { gte: fromIsoDate(prev.from), lte: fromIsoDate(prev.to) } },
  //   _sum: { amount: true },
  // });
  // const byMonth = byMonthRows.map((row) => ({ month: row.month, type: row.type, total: Number(row.total) }));
  //
  // const categories = await db.category.findMany({
  //   where: { userId, id: { in: grouped.map((g) => g.categoryId) } },
  //   select: { id: true, name: true, color: true, groupId: true, group: { select: { name: true } } },
  // });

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
