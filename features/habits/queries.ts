import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags, toIsoDate } from "@/lib";
import { db, requireUser } from "@/lib/server";

import type { HabitDTO } from "./types";

// Mismo patrón que metas: la sesión se resuelve fuera de la caché.
export async function getHabits() {
  const user = await requireUser();
  return getHabitsByUser(user.id);
}

/** Un hábito del usuario actual, o null si no existe o es de otro usuario. */
export async function getHabit(id: string) {
  const habits = await getHabits();
  return habits.find((habit) => habit.id === id) ?? null;
}

async function getHabitsByUser(userId: string): Promise<HabitDTO[]> {
  "use cache";
  cacheTag(cacheTags.habits(userId));
  cacheLife("hours");

  const rows = await db.habit.findMany({
    where: { userId },
    include: { checkIns: { orderBy: { date: "desc" } } },
    orderBy: [{ createdAt: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    targetMinutes: row.targetMinutes,
    scheduleDays: row.scheduleDays,
    archived: row.archivedAt !== null,
    createdAt: toIsoDate(row.createdAt),
    checkIns: row.checkIns.map((c) => ({
      id: c.id,
      date: toIsoDate(c.date),
      minutes: c.minutes,
      comment: c.comment,
    })),
  }));
}
