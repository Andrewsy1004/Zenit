import { z } from "zod";

import { isIsoDate, parseMoneyInput, t } from "@/lib";

const v = t.validation;

const isoDate = z.string().refine(isIsoDate, v.dateInvalid);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, v.tooLong(max))
    .nullish()
    .transform((value) => (value ? value : null));

/** Monto escrito por el usuario ("1.250.000") a unidades menores, > 0. */
const amountSchema = z
  .string()
  .trim()
  .min(1, v.required)
  .transform((value, ctx) => {
    const minor = parseMoneyInput(value);
    if (minor === null) {
      ctx.addIssue({ code: "custom", message: v.amountInvalid });
      return z.NEVER;
    }
    return minor;
  })
  .refine((minor) => minor > 0, v.amountPositive);

export const GOAL_COLORS = [
  "#4f46e5",
  "#7c3aed",
  "#2563eb",
  "#0d9488",
  "#059669",
  "#db2777",
  "#ea580c",
  "#ca8a04",
] as const;

export const goalInputSchema = z
  .object({
    name: z.string().trim().min(1, v.required).max(60, v.tooLong(60)),
    description: optionalText(280),
    targetAmount: amountSchema,
    startDate: isoDate,
    targetDate: isoDate,
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, v.colorInvalid)
      .default(GOAL_COLORS[0]),
  })
  .refine((goal) => goal.targetDate >= goal.startDate, {
    path: ["targetDate"],
    message: t.goals.datesInvalid,
  });

export type GoalInput = z.infer<typeof goalInputSchema>;

export const CONTRIBUTION_KINDS = ["deposit", "withdraw"] as const;

export const contributionInputSchema = z.object({
  goalId: z.string().min(1).max(64),
  kind: z.enum(CONTRIBUTION_KINDS).default("deposit"),
  amount: amountSchema,
  date: isoDate,
  note: optionalText(140),
});

export type ContributionInput = z.infer<typeof contributionInputSchema>;

export const idSchema = z.string().min(1).max(64);
