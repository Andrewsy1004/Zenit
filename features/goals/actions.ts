"use server";

import { updateTag } from "next/cache";

import {
  type ActionState,
  cacheTags,
  type Dictionary,
  fromIsoDate,
  isUniqueViolation,
  validationError,
} from "@/lib";
import { db, getRequestT, requireUserId } from "@/lib/server";

import { goalSchemas, idSchema, type GoalInput } from "./schemas";

const toData = (input: GoalInput) => ({
  name: input.name,
  description: input.description,
  targetAmount: BigInt(input.targetAmount),
  startDate: fromIsoDate(input.startDate),
  targetDate: fromIsoDate(input.targetDate),
  color: input.color,
});

const nameTaken = (t: Dictionary): ActionState => ({
  status: "error",
  message: t.goals.nameTaken,
  fieldErrors: { name: [t.goals.nameTaken] },
});

export async function createGoal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const parsed = goalSchemas(t).goalInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    await db.goal.create({ data: { ...toData(parsed.data), userId } });
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken(t);
    throw error;
  }

  updateTag(cacheTags.goals(userId));
  return { status: "success", message: t.goals.created };
}

export async function updateGoal(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const goalId = idSchema.parse(id);
  const parsed = goalSchemas(t).goalInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    const { count } = await db.goal.updateMany({ where: { id: goalId, userId }, data: toData(parsed.data) });
    if (count === 0) return { status: "error", message: t.common.genericError };
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken(t);
    throw error;
  }

  updateTag(cacheTags.goals(userId));
  return { status: "success", message: t.goals.updated };
}

/** Borra la meta y, en cascada, sus aportes. */
export async function deleteGoal(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const { count } = await db.goal.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.goals(userId));
  return { status: "success", message: t.goals.deleted };
}

/** Aporte o retiro. Un retiro no puede dejar la meta en saldo negativo. */
export async function addContribution(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const parsed = goalSchemas(t).contributionInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);
  const { goalId, kind, amount, date, note } = parsed.data;

  const goal = await db.goal.findFirst({ where: { id: goalId, userId }, select: { id: true } });
  if (!goal) return { status: "error", message: t.common.genericError };

  if (kind === "withdraw") {
    const { _sum } = await db.goalContribution.aggregate({ where: { goalId }, _sum: { amount: true } });
    const saved = Number(_sum.amount ?? 0);
    if (amount > saved) {
      return {
        status: "error",
        message: t.goals.withdrawTooMuch,
        fieldErrors: { amount: [t.goals.withdrawTooMuch] },
      };
    }
  }

  await db.goalContribution.create({
    data: {
      userId,
      goalId,
      amount: BigInt(kind === "withdraw" ? -amount : amount),
      date: fromIsoDate(date),
      note,
    },
  });

  updateTag(cacheTags.goals(userId));
  return {
    status: "success",
    message: kind === "withdraw" ? t.goals.withdrawalAdded : t.goals.contributionAdded,
  };
}

export async function deleteContribution(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await getRequestT();
  const { count } = await db.goalContribution.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.goals(userId));
  return { status: "success", message: t.goals.contributionDeleted };
}
