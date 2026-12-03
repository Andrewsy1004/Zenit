"use server";

import { updateTag } from "next/cache";

import { type ActionState, cacheTags, fromIsoDate, isUniqueViolation, t, validationError } from "@/lib";
import { db, requireUserId } from "@/lib/server";

import { contributionInputSchema, goalInputSchema, idSchema, type GoalInput } from "./schemas";

const msg = t.goals;

const toData = (input: GoalInput) => ({
  name: input.name,
  description: input.description,
  targetAmount: BigInt(input.targetAmount),
  startDate: fromIsoDate(input.startDate),
  targetDate: fromIsoDate(input.targetDate),
  color: input.color,
});

const nameTaken: ActionState = {
  status: "error",
  message: msg.nameTaken,
  fieldErrors: { name: [msg.nameTaken] },
};

export async function createGoal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const parsed = goalInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    await db.goal.create({ data: { ...toData(parsed.data), userId } });
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken;
    throw error;
  }

  updateTag(cacheTags.goals(userId));
  return { status: "success", message: msg.created };
}

export async function updateGoal(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const goalId = idSchema.parse(id);
  const parsed = goalInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error, t.common.validationError);

  try {
    const { count } = await db.goal.updateMany({ where: { id: goalId, userId }, data: toData(parsed.data) });
    if (count === 0) return { status: "error", message: t.common.genericError };
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken;
    throw error;
  }

  updateTag(cacheTags.goals(userId));
  return { status: "success", message: msg.updated };
}

/** Borra la meta y, en cascada, sus aportes. */
export async function deleteGoal(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const { count } = await db.goal.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.goals(userId));
  return { status: "success", message: msg.deleted };
}

/** Aporte o retiro. Un retiro no puede dejar la meta en saldo negativo. */
export async function addContribution(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const parsed = contributionInputSchema.safeParse(Object.fromEntries(formData));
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
        message: msg.withdrawTooMuch,
        fieldErrors: { amount: [msg.withdrawTooMuch] },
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
  return { status: "success", message: kind === "withdraw" ? msg.withdrawalAdded : msg.contributionAdded };
}

export async function deleteContribution(id: string): Promise<ActionState> {
  const userId = await requireUserId();
  const { count } = await db.goalContribution.deleteMany({ where: { id: idSchema.parse(id), userId } });
  if (count === 0) return { status: "error", message: t.common.genericError };

  updateTag(cacheTags.goals(userId));
  return { status: "success", message: msg.contributionDeleted };
}
