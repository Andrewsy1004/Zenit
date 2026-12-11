"use server";

import { updateTag } from "next/cache";

import {
  type ActionState,
  cacheTags,
  type Dictionary,
  fromIsoDate,
  isUniqueViolation,
  toIsoDate,
  validationError,
} from "@/lib";
import { db, getRequestT, requireUserId } from "@/lib/server";

import { habitSchemas, idSchema, type HabitInput } from "./schemas";

const toData = (input: HabitInput) => ({
  name: input.name,
  description: input.description,
  targetMinutes: input.targetMinutes,
  color: input.color,
  scheduleDays: input.scheduleDays,
});

/** `Object.fromEntries` se queda solo con el último checkbox: los días se leen con getAll. */
const parseHabitForm = (t: Dictionary, formData: FormData) =>
  habitSchemas(t).habitInputSchema.safeParse({
    ...Object.fromEntries(formData),
    scheduleDays: formData.getAll("scheduleDays"),
  });

const nameTaken = (t: Dictionary): ActionState => ({
  status: "error",
  message: t.habits.nameTaken,
  fieldErrors: { name: [t.habits.nameTaken] },
});

export async function createHabit(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const parsed = parseHabitForm(t, formData);
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    await db.habit.create({ data: { ...toData(parsed.data), userId } });
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken(t);
    throw error;
  }

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: t.habits.created };
}

export async function updateHabit(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const habitId = idSchema.parse(id);
  const parsed = parseHabitForm(t, formData);
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    const { count } = await db.habit.updateMany({
      where: { id: habitId, userId },
      data: toData(parsed.data),
    });
    if (count === 0) return { status: "error", message: t.common.genericError };
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken(t);
    throw error;
  }

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: t.habits.updated };
}

/** Archivar oculta el hábito de "Hoy" sin perder su historial. */
export async function setHabitArchived(id: string, archived: boolean): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const { count } = await db.habit.updateMany({
    where: { id: idSchema.parse(id), userId },
    data: { archivedAt: archived ? new Date() : null },
  });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: archived ? t.habits.archived : t.habits.restored };
}

/** Borra el hábito y, en cascada, sus registros. */
export async function deleteHabit(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const { count } = await db.habit.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: t.habits.deleted };
}

/** Crea o actualiza el registro de un día (uno por hábito y día). */
export async function saveCheckIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const parsed = habitSchemas(t).checkInInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);
  const { habitId, date, minutes, comment } = parsed.data;

  // Mismo "hoy" (UTC) que usan las páginas.
  if (date > toIsoDate(new Date())) {
    return { status: "error", message: t.habits.futureDate, fieldErrors: { date: [t.habits.futureDate] } };
  }

  const habit = await db.habit.findFirst({ where: { id: habitId, userId }, select: { id: true } });
  if (!habit) return { status: "error", message: t.common.genericError };

  const day = fromIsoDate(date);
  await db.habitCheckIn.upsert({
    where: { habitId_date: { habitId, date: day } },
    create: { userId, habitId, date: day, minutes, comment },
    update: { minutes, comment },
  });

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: t.habits.checkInSaved };
}

export async function deleteCheckIn(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const { count } = await db.habitCheckIn.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: t.habits.checkInDeleted };
}
