import { z } from "zod";

import { type Dictionary, TRANSACTION_TYPES } from "@/lib";

export const idSchema = z.string().min(1).max(64);

export const DEFAULT_CATEGORY_COLOR = "#64748b";

/** Colores sugeridos al crear o editar una categoría (en minúsculas). */
export const CATEGORY_COLORS = [
  DEFAULT_CATEGORY_COLOR,
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#0ea5e9",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
] as const;

/** Esquemas con los mensajes de validación en el idioma del diccionario. */
export function categorySchemas(t: Dictionary) {
  const v = t.validation;

  /** "" o ausente se vuelve null: así llegan los campos opcionales desde FormData. */
  const optionalText = (max: number) =>
    z
      .string()
      .trim()
      .max(max, v.tooLong(max))
      .nullish()
      .transform((value) => (value ? value : null));

  const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, v.colorInvalid);

  const categoryInputSchema = z.object({
    name: z.string().trim().min(1, v.required).max(40, v.tooLong(40)),
    type: z.enum(TRANSACTION_TYPES, { error: v.required }),
    color: hexColorSchema.default(DEFAULT_CATEGORY_COLOR),
    icon: optionalText(32),
    groupId: optionalText(64),
  });

  const groupInputSchema = z.object({
    name: z.string().trim().min(1, v.required).max(40, v.tooLong(40)),
    color: hexColorSchema.nullish().transform((value) => value ?? null),
  });

  return { hexColorSchema, categoryInputSchema, groupInputSchema };
}

type CategorySchemas = ReturnType<typeof categorySchemas>;
export type CategoryInput = z.infer<CategorySchemas["categoryInputSchema"]>;
export type GroupInput = z.infer<CategorySchemas["groupInputSchema"]>;
