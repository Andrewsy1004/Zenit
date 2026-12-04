import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags, toIsoDate } from "@/lib";
import { db, requireUser } from "@/lib/server";

import type { TransactionFilters } from "./schemas";
import type { TransactionDTO } from "./types";
import { buildTransactionWhere } from "./where";

const PAGE_SIZE = 200;
/** Tope del extracto PDF: alto para cubrir rangos largos sin generar documentos inmanejables. */
export const EXPORT_LIMIT = 5000;

export async function getTransactions(filters: TransactionFilters) {
  const user = await requireUser();
  return getTransactionsByUser(user.id, filters, PAGE_SIZE);
}

/** Movimientos para el extracto PDF: mismos filtros que la lista, con un tope mayor. */
export async function getTransactionsForExport(userId: string, filters: TransactionFilters) {
  return getTransactionsByUser(userId, filters, EXPORT_LIMIT);
}

async function getTransactionsByUser(
  userId: string,
  filters: TransactionFilters,
  take: number,
): Promise<TransactionDTO[]> {
  "use cache";
  cacheTag(cacheTags.transactions(userId));
  cacheLife("hours");

  const rows = await db.transaction.findMany({
    where: buildTransactionWhere(userId, filters),
    include: {
      category: {
        select: { id: true, name: true, color: true, groupId: true, group: { select: { name: true } } },
      },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take,
  });

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    amount: Number(row.amount),
    date: toIsoDate(row.date),
    description: row.description,
    category: {
      id: row.category.id,
      name: row.category.name,
      color: row.category.color,
      groupId: row.category.groupId,
      groupName: row.category.group?.name ?? null,
    },
  }));
}
