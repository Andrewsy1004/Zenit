import { z } from "zod";

import { type Dictionary, isIsoDate } from "@/lib";

const MAX_MINUTES = 24 * 60;

export const HABIT_COLORS = [
  "#4f46e5",
  "#7c3aed",
  "#2563eb",
  "#0d9488",
  "#059669",
  "#db2777",
  "#ea580c",
  "#ca8a04",
] as const;

export const idSchema = z.string().min(1).max(64);

/** Esquemas con los mensajes de validación en el idioma del diccionario. */
export function habitSchemas(t: Dictionary) {
  const v = t.validation;

  const isoDate = z.string().refine(isIsoDate, v.dateInvalid);

  const optionalText = (max: number) =>
    z
      .string()
      .trim()
      .max(max, v.tooLong(max))
      .nullish()
      .transform((value) => (value ? value : null));

  /** Texto del formulario a minutos enteros en [min, 1440]. Vacío -> `empty`. */
  const minutesField = <T extends number | null>(min: number, empty: T) =>
    z
      .string()
      .trim()
      .nullish()
      .transform((value, ctx): number | T => {
        if (!value) return empty;
        const n = Number(value);
        if (!Number.isInteger(n) || n < min || n > MAX_MINUTES) {
          ctx.addIssue({ code: "custom", message: v.minutesInvalid });
          return z.NEVER;
        }
        return n;
      });

  const habitInputSchema = z.object({
    name: z.string().trim().min(1, v.required).max(60, v.tooLong(60)),
    description: optionalText(280),
    targetMinutes: minutesField(1, null),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, v.colorInvalid)
      .default(HABIT_COLORS[0]),
    /** Días de la semana (0 = domingo). Sin enviar = todos. */
    scheduleDays: z
      .array(z.coerce.number().int().min(0).max(6))
      .min(1, v.scheduleRequired)
      .default([0, 1, 2, 3, 4, 5, 6])
      .transform((days) => [...new Set(days)].sort((a, b) => a - b)),
  });

  const checkInInputSchema = z.object({
    habitId: z.string().min(1).max(64),
    date: isoDate,
    minutes: minutesField(0, 0),
    comment: optionalText(500),
  });

  return { habitInputSchema, checkInInputSchema };
}

type HabitSchemas = ReturnType<typeof habitSchemas>;
export type HabitInput = z.infer<HabitSchemas["habitInputSchema"]>;
export type CheckInInput = z.infer<HabitSchemas["checkInInputSchema"]>;
