import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags, paginate, type Pagination, toIsoDate } from "@/lib";
import { db, requireUser } from "@/lib/server";

import type { TransactionFilters } from "./schemas";
import type { TransactionDTO } from "./types";
import { buildTransactionWhere } from "./where";

/** Movimientos por página en la lista. */
const PAGE_SIZE = 10;
/** Tope del extracto PDF: alto para cubrir rangos largos sin generar documentos inmanejables. */
export const EXPORT_LIMIT = 5000;

/** Una página de movimientos. Si `page` ya no existe, devuelve la última. */
export async function getTransactionsPage(
  filters: TransactionFilters,
  page: number,
): Promise<{ transactions: TransactionDTO[]; pagination: Pagination }> {
  const user = await requireUser();
  const pagination = paginate(await countTransactionsByUser(user.id, filters), page, PAGE_SIZE);
  const skip = (pagination.page - 1) * PAGE_SIZE;
  return { transactions: await getTransactionsByUser(user.id, filters, PAGE_SIZE, skip), pagination };
}

/** Movimientos para el extracto PDF: mismos filtros que la lista, con un tope mayor. */
export async function getTransactionsForExport(userId: string, filters: TransactionFilters) {
  return getTransactionsByUser(userId, filters, EXPORT_LIMIT);
}

async function countTransactionsByUser(userId: string, filters: TransactionFilters): Promise<number> {
  "use cache";
  cacheTag(cacheTags.transactions(userId));
  cacheLife("hours");

  return db.transaction.count({ where: buildTransactionWhere(userId, filters) });
}

async function getTransactionsByUser(
  userId: string,
  filters: TransactionFilters,
  take: number,
  skip = 0,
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
    // `id` desempata: sin orden total, una fila podría repetirse o faltar entre páginas.
    orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take,
    skip,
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
