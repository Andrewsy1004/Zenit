"use server";

import { updateTag } from "next/cache";

import { type ActionState, cacheTags, fromIsoDate, t, validationError } from "@/lib";
import { db, requireUserId } from "@/lib/server";

import { transactionInputSchema, type TransactionInput } from "./schemas";

const msg = t.transactions;

/** La categoría debe ser del usuario, estar activa y coincidir con el tipo del movimiento. */
async function checkCategory(userId: string, input: TransactionInput, allowArchivedId?: string) {
  const category = await db.category.findFirst({
    where: { id: input.categoryId, userId },
    select: { id: true, type: true, archived: true },
  });
  if (!category) return false;
  if (category.archived && category.id !== allowArchivedId) return false;
  return category.type === input.type;
}

const toData = (input: TransactionInput) => ({
  type: input.type,
  amount: BigInt(input.amount),
  date: fromIsoDate(input.date),
  description: input.description,
  categoryId: input.categoryId,
});

const categoryError = (): ActionState => ({
  status: "error",
  message: msg.categoryMismatch,
  fieldErrors: { categoryId: [msg.categoryMismatch] },
});

export async function createTransaction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const parsed = transactionInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);
  if (!(await checkCategory(userId, parsed.data))) return categoryError();

  await db.transaction.create({ data: { ...toData(parsed.data), userId } });

  updateTag(cacheTags.transactions(userId));
  return { status: "success", message: msg.created };
}

export async function updateTransaction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const parsed = transactionInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  const current = await db.transaction.findFirst({ where: { id, userId }, select: { categoryId: true } });
  if (!current) return { status: "error", message: t.common.genericError };
  // Editar un movimiento cuya categoría ya está archivada no debe obligar a cambiarla.
  if (!(await checkCategory(userId, parsed.data, current.categoryId))) return categoryError();

  await db.transaction.updateMany({ where: { id, userId }, data: toData(parsed.data) });

  updateTag(cacheTags.transactions(userId));
  return { status: "success", message: msg.updated };
}

export async function deleteTransaction(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const { count } = await db.transaction.deleteMany({ where: { id, userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.transactions(userId));
  return { status: "success", message: msg.deleted };
}
