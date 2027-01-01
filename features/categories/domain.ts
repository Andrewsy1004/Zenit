// Pura y testeable: sin server-only ni acceso a la base de datos.
import { TRANSACTION_TYPES, type TransactionType } from "@/lib";

import type { CategoryDTO } from "./types";

/** Categorías por página en la lista. */
export const CATEGORY_PAGE_SIZE = 8;

/** `?type=` de la URL; un valor inválido equivale a no filtrar. */
export function parseCategoryType(value: string | string[] | undefined): TransactionType | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return TRANSACTION_TYPES.find((type) => type === raw) ?? null;
}

/** Categorías del tipo elegido, con las archivadas al final (conserva el orden dentro de cada parte). */
export function listCategories(categories: CategoryDTO[], type: TransactionType | null): CategoryDTO[] {
  const visible = type ? categories.filter((c) => c.type === type) : categories;
  return [...visible.filter((c) => !c.archived), ...visible.filter((c) => c.archived)];
}

/** Cuántas categorías tiene cada grupo, por id. */
export function countByGroup(categories: CategoryDTO[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { groupId } of categories) if (groupId) counts.set(groupId, (counts.get(groupId) ?? 0) + 1);
  return counts;
}
