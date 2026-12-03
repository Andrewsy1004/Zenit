import "server-only";

import { mockDb, newId, prismaLikeError } from "@/lib/server";

import type { CategoryInput, GroupInput } from "./schemas";

// MODO DEMO: equivalentes en memoria de las operaciones Prisma de actions.ts.
// Imitan las mismas reglas (nombre único, FK restrict, SetNull) y lanzan los mismos códigos de error.
// Borrar este archivo al conectar Neon.

const isTaken = (userId: string, name: string, exceptId?: string) =>
  mockDb.categories.some(
    (c) => c.userId === userId && c.id !== exceptId && c.name.toLowerCase() === name.toLowerCase(),
  );

function assertOwnGroup(userId: string, groupId: string | null) {
  if (groupId && !mockDb.groups.some((g) => g.id === groupId && g.userId === userId)) {
    throw new Error("Grupo no encontrado");
  }
}

export function createCategory(userId: string, input: CategoryInput) {
  assertOwnGroup(userId, input.groupId);
  if (isTaken(userId, input.name)) throw prismaLikeError("P2002");
  mockDb.categories.push({ id: newId("cat"), userId, archived: false, ...input });
}

export function getCategoryWithCount(userId: string, id: string) {
  const category = mockDb.categories.find((c) => c.id === id && c.userId === userId);
  if (!category) return null;
  const transactions = mockDb.transactions.filter((tx) => tx.categoryId === id).length;
  return { type: category.type, _count: { transactions } };
}

export function updateCategory(userId: string, id: string, input: CategoryInput) {
  assertOwnGroup(userId, input.groupId);
  if (isTaken(userId, input.name, id)) throw prismaLikeError("P2002");
  const category = mockDb.categories.find((c) => c.id === id && c.userId === userId);
  if (category) Object.assign(category, input);
}

export function deleteCategory(userId: string, id: string): number {
  const index = mockDb.categories.findIndex((c) => c.id === id && c.userId === userId);
  if (index === -1) return 0;
  if (mockDb.transactions.some((tx) => tx.categoryId === id)) throw prismaLikeError("P2003");
  mockDb.categories.splice(index, 1);
  return 1;
}

export function setArchived(userId: string, id: string, archived: boolean): number {
  const category = mockDb.categories.find((c) => c.id === id && c.userId === userId);
  if (!category) return 0;
  category.archived = archived;
  return 1;
}

export function findCategories(userId: string, ids: string[]) {
  return mockDb.categories
    .filter((c) => c.userId === userId && ids.includes(c.id))
    .map(({ id, type }) => ({ id, type }));
}

export function reassignTransactions(userId: string, fromId: string, toId: string) {
  for (const tx of mockDb.transactions) {
    if (tx.userId === userId && tx.categoryId === fromId) tx.categoryId = toId;
  }
}

export function createGroup(userId: string, input: GroupInput) {
  if (mockDb.groups.some((g) => g.userId === userId && g.name.toLowerCase() === input.name.toLowerCase())) {
    throw prismaLikeError("P2002");
  }
  mockDb.groups.push({ id: newId("grp"), userId, ...input });
}

export function deleteGroup(userId: string, id: string): number {
  const index = mockDb.groups.findIndex((g) => g.id === id && g.userId === userId);
  if (index === -1) return 0;
  mockDb.groups.splice(index, 1);
  for (const c of mockDb.categories) if (c.groupId === id) c.groupId = null;
  return 1;
}
