"use server";

import { updateTag } from "next/cache";

import { type ActionState, cacheTags, isForeignKeyViolation, isUniqueViolation, t, validationError } from "@/lib";
import { requireUserId } from "@/lib/server";
// BASE DE DATOS: descomentar al conectar Neon.
// import { db } from "@/lib/server";

import * as demo from "./demo-store";
import { categoryInputSchema, groupInputSchema, idSchema } from "./schemas";

// MODO DEMO: cada action llama a `demo.*` (en memoria). El código de Prisma original está
// comentado justo debajo de cada llamada; al conectar Neon, descomentarlo y borrar la línea demo.

const msg = t.categories;

function invalidate(userId: string) {
  updateTag(cacheTags.categories(userId));
  // Los movimientos muestran nombre/color de categoría: también se refrescan.
  updateTag(cacheTags.transactions(userId));
}

// BASE DE DATOS:
// /** El grupo, si viene, debe ser del mismo usuario. */
// async function assertOwnGroup(userId: string, groupId: string | null) {
//   if (!groupId) return;
//   const group = await db.categoryGroup.findFirst({ where: { id: groupId, userId } });
//   if (!group) throw new Error("Grupo no encontrado");
// }

export async function createCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const parsed = categoryInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    demo.createCategory(userId, parsed.data);
    // BASE DE DATOS:
    // await assertOwnGroup(userId, parsed.data.groupId);
    // await db.category.create({ data: { ...parsed.data, userId } });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", message: msg.nameTaken, fieldErrors: { name: [msg.nameTaken] } };
    }
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: msg.created };
}

export async function updateCategory(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const categoryId = idSchema.parse(id);
  const parsed = categoryInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    const current = demo.getCategoryWithCount(userId, categoryId);
    // BASE DE DATOS:
    // await assertOwnGroup(userId, parsed.data.groupId);
    // const current = await db.category.findFirst({
    //   where: { id: categoryId, userId },
    //   select: { type: true, _count: { select: { transactions: true } } },
    // });
    if (!current) return { status: "error", message: t.common.genericError };
    // Cambiar el tipo dejaría movimientos inconsistentes (un gasto en categoría de ingreso).
    if (current.type !== parsed.data.type && current._count.transactions > 0) {
      return { status: "error", message: msg.hasTransactions, fieldErrors: { type: [msg.hasTransactions] } };
    }
    demo.updateCategory(userId, categoryId, parsed.data);
    // BASE DE DATOS:
    // await db.category.update({ where: { id: categoryId }, data: parsed.data });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", message: msg.nameTaken, fieldErrors: { name: [msg.nameTaken] } };
    }
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: msg.updated };
}

/** No borra si tiene movimientos: devuelve error para ofrecer reasignar o archivar. */
export async function deleteCategory(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const categoryId = idSchema.parse(id);

  try {
    const count = demo.deleteCategory(userId, categoryId);
    // BASE DE DATOS:
    // const { count } = await db.category.deleteMany({ where: { id: categoryId, userId } });
    if (count === 0) return { status: "error", message: t.common.genericError };
  } catch (error) {
    if (isForeignKeyViolation(error)) return { status: "error", message: msg.hasTransactions };
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: msg.deleted };
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<ActionState> {
  const userId = await requireUserId();
  const categoryId = idSchema.parse(id);
  const count = demo.setArchived(userId, categoryId, archived);
  // BASE DE DATOS:
  // const { count } = await db.category.updateMany({
  //   where: { id: categoryId, userId },
  //   data: { archived },
  // });
  if (count === 0) return { status: "error", message: t.common.genericError };

  invalidate(userId);
  return { status: "success" };
}

/** Mueve todos los movimientos de una categoría a otra del mismo usuario y tipo. */
export async function reassignCategoryTransactions(fromId: string, toId: string): Promise<ActionState> {
  const userId = await requireUserId();
  const rows = demo.findCategories(userId, [idSchema.parse(fromId), idSchema.parse(toId)]);
  // BASE DE DATOS:
  // const rows = await db.category.findMany({
  //   where: { id: { in: [idSchema.parse(fromId), idSchema.parse(toId)] }, userId },
  //   select: { id: true, type: true },
  // });
  const from = rows.find((row) => row.id === fromId);
  const to = rows.find((row) => row.id === toId);
  if (!from || !to || from.id === to.id || from.type !== to.type) {
    return { status: "error", message: t.transactions.categoryMismatch };
  }

  demo.reassignTransactions(userId, from.id, to.id);
  // BASE DE DATOS:
  // await db.transaction.updateMany({
  //   where: { categoryId: from.id, userId },
  //   data: { categoryId: to.id },
  // });

  invalidate(userId);
  return { status: "success" };
}

export async function createGroup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const parsed = groupInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    demo.createGroup(userId, parsed.data);
    // BASE DE DATOS:
    // await db.categoryGroup.create({ data: { ...parsed.data, userId } });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        status: "error",
        message: msg.groups.nameTaken,
        fieldErrors: { name: [msg.groups.nameTaken] },
      };
    }
    throw error;
  }

  invalidate(userId);
  return { status: "success", message: msg.groups.created };
}

/** Eliminar un grupo deja sus categorías sin grupo (onDelete: SetNull). */
export async function deleteGroup(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const count = demo.deleteGroup(userId, idSchema.parse(id));
  // BASE DE DATOS:
  // const { count } = await db.categoryGroup.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  invalidate(userId);
  return { status: "success", message: msg.groups.deleted };
}
