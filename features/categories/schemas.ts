import { z } from "zod";

import { type Dictionary, TRANSACTION_TYPES } from "@/lib";

export const idSchema = z.string().min(1).max(64);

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
    color: hexColorSchema.default("#64748b"),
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
