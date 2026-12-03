import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib";
import { db, requireUser } from "@/lib/server";

import type { CategoryDTO, CategoryGroupDTO } from "./types";

// Patrón: la función exportada resuelve el usuario de la sesión y pasa solo el id
// a una función cacheada NO exportada (nadie puede pedir datos de otro usuario).

export async function getCategories(options?: { includeArchived?: boolean }) {
  const user = await requireUser();
  const all = await getCategoriesByUser(user.id);
  return options?.includeArchived ? all : all.filter((c) => !c.archived);
}

export async function getCategoryGroups() {
  const user = await requireUser();
  return getGroupsByUser(user.id);
}

async function getCategoriesByUser(userId: string): Promise<CategoryDTO[]> {
  "use cache";
  cacheTag(cacheTags.categories(userId));
  cacheLife("hours");

  const rows = await db.category.findMany({
    where: { userId },
    include: { group: { select: { name: true } } },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    color: row.color,
    icon: row.icon,
    archived: row.archived,
    groupId: row.groupId,
    groupName: row.group?.name ?? null,
  }));
}

async function getGroupsByUser(userId: string): Promise<CategoryGroupDTO[]> {
  "use cache";
  cacheTag(cacheTags.categories(userId));
  cacheLife("hours");

  return db.categoryGroup.findMany({
    where: { userId },
    select: { id: true, name: true, color: true },
    orderBy: { name: "asc" },
  });
}
