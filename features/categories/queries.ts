import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib";
import { mockDb, requireUser } from "@/lib/server";
// BASE DE DATOS: descomentar al conectar Neon (y borrar `mockDb` del import de arriba).
// import { db } from "@/lib/server";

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

  // MODO DEMO:
  const groupName = new Map(mockDb.groups.map((g) => [g.id, g.name]));
  return mockDb.categories
    .filter((c) => c.userId === userId)
    .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, "es"))
    .map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      color: c.color,
      icon: c.icon,
      archived: c.archived,
      groupId: c.groupId,
      groupName: c.groupId ? (groupName.get(c.groupId) ?? null) : null,
    }));

  // BASE DE DATOS:
  // const rows = await db.category.findMany({
  //   where: { userId },
  //   include: { group: { select: { name: true } } },
  //   orderBy: [{ type: "asc" }, { name: "asc" }],
  // });
  //
  // return rows.map((row) => ({
  //   id: row.id,
  //   name: row.name,
  //   type: row.type,
  //   color: row.color,
  //   icon: row.icon,
  //   archived: row.archived,
  //   groupId: row.groupId,
  //   groupName: row.group?.name ?? null,
  // }));
}

async function getGroupsByUser(userId: string): Promise<CategoryGroupDTO[]> {
  "use cache";
  cacheTag(cacheTags.categories(userId));
  cacheLife("hours");

  // MODO DEMO:
  return mockDb.groups
    .filter((g) => g.userId === userId)
    .map(({ id, name, color }) => ({ id, name, color }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  // BASE DE DATOS:
  // return db.categoryGroup.findMany({
  //   where: { userId },
  //   select: { id: true, name: true, color: true },
  //   orderBy: { name: "asc" },
  // });
}
