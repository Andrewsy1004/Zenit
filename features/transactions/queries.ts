import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib";
import { mockDb, requireUser } from "@/lib/server";
// BASE DE DATOS: descomentar al conectar Neon (y borrar `mockDb` del import de arriba).
// import { toIsoDate } from "@/lib";
// import { db } from "@/lib/server";
// import { buildTransactionWhere } from "./where";

import type { TransactionFilters } from "./schemas";
import type { TransactionDTO } from "./types";
import { matchesTransactionFilters } from "./where";

const PAGE_SIZE = 200;

export async function getTransactions(filters: TransactionFilters) {
  const user = await requireUser();
  return getTransactionsByUser(user.id, filters);
}

async function getTransactionsByUser(userId: string, filters: TransactionFilters): Promise<TransactionDTO[]> {
  "use cache";
  cacheTag(cacheTags.transactions(userId));
  cacheLife("hours");

  // MODO DEMO:
  const categories = new Map(mockDb.categories.map((c) => [c.id, c]));
  const groups = new Map(mockDb.groups.map((g) => [g.id, g.name]));
  return mockDb.transactions
    .flatMap((tx) => {
      const category = categories.get(tx.categoryId);
      if (!category || !matchesTransactionFilters({ ...tx, groupId: category.groupId }, userId, filters)) return [];
      return [
        {
          id: tx.id,
          type: tx.type,
          amount: tx.amount,
          date: tx.date,
          description: tx.description,
          createdAt: tx.createdAt,
          category: {
            id: category.id,
            name: category.name,
            color: category.color,
            groupId: category.groupId,
            groupName: category.groupId ? (groups.get(category.groupId) ?? null) : null,
          },
        },
      ];
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, PAGE_SIZE)
    .map(({ createdAt: _createdAt, ...dto }) => dto);

  // BASE DE DATOS:
  // const rows = await db.transaction.findMany({
  //   where: buildTransactionWhere(userId, filters),
  //   include: {
  //     category: { select: { id: true, name: true, color: true, groupId: true, group: { select: { name: true } } } },
  //   },
  //   orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  //   take: PAGE_SIZE,
  // });
  //
  // return rows.map((row) => ({
  //   id: row.id,
  //   type: row.type,
  //   amount: Number(row.amount),
  //   date: toIsoDate(row.date),
  //   description: row.description,
  //   category: {
  //     id: row.category.id,
  //     name: row.category.name,
  //     color: row.category.color,
  //     groupId: row.category.groupId,
  //     groupName: row.category.group?.name ?? null,
  //   },
  // }));
}
