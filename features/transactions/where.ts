import type { Prisma } from "@/generated/prisma/client";
import { fromIsoDate, type TransactionType } from "@/lib";

import type { TransactionFilters } from "./schemas";

// Pura y testeable: sin server-only ni acceso a la base de datos.

/** Traduce filtros validados a un `where` de Prisma. Siempre acotado por userId. */
export function buildTransactionWhere(userId: string, f: TransactionFilters): Prisma.TransactionWhereInput {
  return {
    userId,
    type: f.type,
    categoryId: f.categoryId,
    category: f.groupId ? { groupId: f.groupId } : undefined,
    date: f.from || f.to ? { gte: f.from && fromIsoDate(f.from), lte: f.to && fromIsoDate(f.to) } : undefined,
    amount: f.min !== undefined || f.max !== undefined ? { gte: toBigInt(f.min), lte: toBigInt(f.max) } : undefined,
    description: f.q ? { contains: f.q, mode: "insensitive" } : undefined,
  };
}

const toBigInt = (value: number | undefined) => (value === undefined ? undefined : BigInt(value));

type FilterableTransaction = {
  userId: string;
  type: TransactionType;
  amount: number;
  date: string;
  description: string | null;
  categoryId: string;
  groupId: string | null;
};

/** MODO DEMO: misma semántica que `buildTransactionWhere`, aplicada en memoria. */
export function matchesTransactionFilters(tx: FilterableTransaction, userId: string, f: TransactionFilters): boolean {
  return (
    tx.userId === userId &&
    (!f.type || tx.type === f.type) &&
    (!f.categoryId || tx.categoryId === f.categoryId) &&
    (!f.groupId || tx.groupId === f.groupId) &&
    (!f.from || tx.date >= f.from) &&
    (!f.to || tx.date <= f.to) &&
    (f.min === undefined || tx.amount >= f.min) &&
    (f.max === undefined || tx.amount <= f.max) &&
    (!f.q || (tx.description ?? "").toLocaleLowerCase("es").includes(f.q.toLocaleLowerCase("es")))
  );
}
