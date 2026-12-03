import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags, toIsoDate } from "@/lib";
import { db, requireUser } from "@/lib/server";

import type { GoalDTO } from "./types";

// Mismo patrón que categorías: la sesión se resuelve fuera de la caché.
export async function getGoals() {
  const user = await requireUser();
  return getGoalsByUser(user.id);
}

async function getGoalsByUser(userId: string): Promise<GoalDTO[]> {
  "use cache";
  cacheTag(cacheTags.goals(userId));
  cacheLife("hours");

  const rows = await db.goal.findMany({
    where: { userId },
    include: { contributions: { orderBy: [{ date: "desc" }, { createdAt: "desc" }] } },
    orderBy: [{ targetDate: "asc" }, { name: "asc" }],
  });

  return rows.map((row) => {
    const contributions = row.contributions.map((c) => ({
      id: c.id,
      amount: Number(c.amount),
      date: toIsoDate(c.date),
      note: c.note,
    }));
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      targetAmount: Number(row.targetAmount),
      startDate: toIsoDate(row.startDate),
      targetDate: toIsoDate(row.targetDate),
      color: row.color,
      saved: contributions.reduce((sum, c) => sum + c.amount, 0),
      contributions,
    };
  });
}
