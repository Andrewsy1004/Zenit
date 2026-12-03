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
    amount:
      f.min !== undefined || f.max !== undefined ? { gte: toBigInt(f.min), lte: toBigInt(f.max) } : undefined,
    description: f.q ? { contains: f.q, mode: "insensitive" } : undefined,
  };
}

const toBigInt = (value: number | undefined) => (value === undefined ? undefined : BigInt(value));
