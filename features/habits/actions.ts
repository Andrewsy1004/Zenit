"use server";

import { updateTag } from "next/cache";

import {
  type ActionState,
  cacheTags,
  fromIsoDate,
  isUniqueViolation,
  t,
  toIsoDate,
  validationError,
} from "@/lib";
import { db, requireUserId } from "@/lib/server";

import { checkInInputSchema, habitInputSchema, idSchema, type HabitInput } from "./schemas";

const msg = t.habits;

const toData = (input: HabitInput) => ({
  name: input.name,
  description: input.description,
  targetMinutes: input.targetMinutes,
  color: input.color,
  scheduleDays: input.scheduleDays,
});

/** `Object.fromEntries` se queda solo con el último checkbox: los días se leen con getAll. */
const parseHabitForm = (formData: FormData) =>
  habitInputSchema.safeParse({
    ...Object.fromEntries(formData),
    scheduleDays: formData.getAll("scheduleDays"),
  });

const nameTaken: ActionState = {
  status: "error",
  message: msg.nameTaken,
  fieldErrors: { name: [msg.nameTaken] },
};

export async function createHabit(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const parsed = parseHabitForm(formData);
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    await db.habit.create({ data: { ...toData(parsed.data), userId } });
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken;
    throw error;
  }

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: msg.created };
}

export async function updateHabit(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const habitId = idSchema.parse(id);
  const parsed = parseHabitForm(formData);
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    const { count } = await db.habit.updateMany({
      where: { id: habitId, userId },
      data: toData(parsed.data),
    });
    if (count === 0) return { status: "error", message: t.common.genericError };
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken;
    throw error;
  }

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: msg.updated };
}

/** Archivar oculta el hábito de "Hoy" sin perder su historial. */
export async function setHabitArchived(id: string, archived: boolean): Promise<ActionState> {
  const userId = await requireUserId();
  const { count } = await db.habit.updateMany({
    where: { id: idSchema.parse(id), userId },
    data: { archivedAt: archived ? new Date() : null },
  });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: archived ? msg.archived : msg.restored };
}

/** Borra el hábito y, en cascada, sus registros. */
export async function deleteHabit(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const { count } = await db.habit.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: msg.deleted };
}

/** Crea o actualiza el registro de un día (uno por hábito y día). */
export async function saveCheckIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const parsed = checkInInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);
  const { habitId, date, minutes, comment } = parsed.data;

  // Mismo "hoy" (UTC) que usan las páginas.
  if (date > toIsoDate(new Date())) {
    return { status: "error", message: msg.futureDate, fieldErrors: { date: [msg.futureDate] } };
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
  return { status: "success", message: msg.checkInSaved };
}

export async function deleteCheckIn(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const { count } = await db.habitCheckIn.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.habits(userId));
  return { status: "success", message: msg.checkInDeleted };
}
