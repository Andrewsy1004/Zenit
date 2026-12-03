import "server-only";

import { mockDb, newId } from "@/lib/server";

import type { TransactionInput } from "./schemas";

// MODO DEMO: equivalentes en memoria de las operaciones Prisma de actions.ts.
// Borrar este archivo al conectar Neon.

export function findCategory(userId: string, id: string) {
  const category = mockDb.categories.find((c) => c.id === id && c.userId === userId);
  return category ? { id: category.id, type: category.type, archived: category.archived } : null;
}

export function findTransaction(userId: string, id: string) {
  const tx = mockDb.transactions.find((row) => row.id === id && row.userId === userId);
  return tx ? { categoryId: tx.categoryId } : null;
}

export function createTransaction(userId: string, input: TransactionInput) {
  mockDb.transactions.push({ id: newId("tx"), userId, createdAt: Date.now(), ...input });
}

export function updateTransaction(userId: string, id: string, input: TransactionInput) {
  const tx = mockDb.transactions.find((row) => row.id === id && row.userId === userId);
  if (tx) Object.assign(tx, input);
}

export function deleteTransaction(userId: string, id: string): number {
  const index = mockDb.transactions.findIndex((row) => row.id === id && row.userId === userId);
  if (index === -1) return 0;
  mockDb.transactions.splice(index, 1);
  return 1;
}
