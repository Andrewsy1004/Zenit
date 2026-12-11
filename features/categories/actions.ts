"use server";

import { updateTag } from "next/cache";

import {
  type ActionState,
  cacheTags,
  isForeignKeyViolation,
  isUniqueViolation,
  validationError,
} from "@/lib";
import { db, getRequestT, requireUserId } from "@/lib/server";

import { categorySchemas, idSchema } from "./schemas";

function invalidate(userId: string) {
  updateTag(cacheTags.categories(userId));
  // Los movimientos muestran nombre/color de categoría: también se refrescan.
  updateTag(cacheTags.transactions(userId));
}

/** El grupo, si viene, debe ser del mismo usuario. */
async function assertOwnGroup(userId: string, groupId: string | null) {
  if (!groupId) return;
  const group = await db.categoryGroup.findFirst({ where: { id: groupId, userId }, select: { id: true } });
  if (!group) throw new Error("Grupo no encontrado");
}

export async function createCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const parsed = categorySchemas(t).categoryInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    await assertOwnGroup(userId, parsed.data.groupId);
    await db.category.create({ data: { ...parsed.data, userId } });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        status: "error",
        message: t.categories.nameTaken,
        fieldErrors: { name: [t.categories.nameTaken] },
      };
    }
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: t.categories.created };
}

export async function updateCategory(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const categoryId = idSchema.parse(id);
  const parsed = categorySchemas(t).categoryInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    await assertOwnGroup(userId, parsed.data.groupId);
    const current = await db.category.findFirst({
      where: { id: categoryId, userId },
      select: { type: true, _count: { select: { transactions: true } } },
    });
    if (!current) return { status: "error", message: t.common.genericError };
    // Cambiar el tipo dejaría movimientos inconsistentes (un gasto en categoría de ingreso).
    if (current.type !== parsed.data.type && current._count.transactions > 0) {
      return {
        status: "error",
        message: t.categories.hasTransactions,
        fieldErrors: { type: [t.categories.hasTransactions] },
      };
    }
    await db.category.updateMany({ where: { id: categoryId, userId }, data: parsed.data });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        status: "error",
        message: t.categories.nameTaken,
        fieldErrors: { name: [t.categories.nameTaken] },
      };
    }
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: t.categories.updated };
}

/** No borra si tiene movimientos: devuelve error para ofrecer reasignar o archivar. */
export async function deleteCategory(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const categoryId = idSchema.parse(id);

  try {
    const { count } = await db.category.deleteMany({ where: { id: categoryId, userId } });
    if (count === 0) return { status: "error", message: t.common.genericError };
  } catch (error) {
    if (isForeignKeyViolation(error)) return { status: "error", message: t.categories.hasTransactions };
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: t.categories.deleted };
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const categoryId = idSchema.parse(id);
  const { count } = await db.category.updateMany({
    where: { id: categoryId, userId },
    data: { archived },
  });
  if (count === 0) return { status: "error", message: t.common.genericError };

  invalidate(userId);
  return { status: "success" };
}

/** Mueve todos los movimientos de una categoría a otra del mismo usuario y tipo. */
export async function reassignCategoryTransactions(fromId: string, toId: string): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const rows = await db.category.findMany({
    where: { id: { in: [idSchema.parse(fromId), idSchema.parse(toId)] }, userId },
    select: { id: true, type: true },
  });
  const from = rows.find((row) => row.id === fromId);
  const to = rows.find((row) => row.id === toId);
  if (!from || !to || from.id === to.id || from.type !== to.type) {
    return { status: "error", message: t.transactions.categoryMismatch };
  }

  await db.transaction.updateMany({
    where: { categoryId: from.id, userId },
    data: { categoryId: to.id },
  });

  invalidate(userId);
  return { status: "success" };
}

export async function createGroup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const parsed = categorySchemas(t).groupInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    await db.categoryGroup.create({ data: { ...parsed.data, userId } });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        status: "error",
        message: t.categories.groups.nameTaken,
        fieldErrors: { name: [t.categories.groups.nameTaken] },
      };
    }
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: t.categories.groups.created };
}

export async function updateGroup(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const groupId = idSchema.parse(id);
  const parsed = categorySchemas(t).groupInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    const { count } = await db.categoryGroup.updateMany({
      where: { id: groupId, userId },
      data: { name: parsed.data.name },
    });
    if (count === 0) return { status: "error", message: t.common.genericError };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        status: "error",
        message: t.categories.groups.nameTaken,
        fieldErrors: { name: [t.categories.groups.nameTaken] },
      };
    }
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: t.categories.groups.updated };
}

/** Eliminar un grupo deja sus categorías sin grupo (onDelete: SetNull). */
export async function deleteGroup(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const { count } = await db.categoryGroup.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  invalidate(userId);
  return { status: "success", message: t.categories.groups.deleted };
}
