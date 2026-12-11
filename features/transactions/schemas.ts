import { z } from "zod";

import { type Dictionary, isIsoDate, parseMoneyInput, TRANSACTION_TYPES } from "@/lib";

/** Esquemas del formulario con los mensajes de validación en el idioma de `t`. */
export function transactionSchemas(t: Dictionary) {
  const v = t.validation;

  /** Monto escrito por el usuario ("1.250.000,50") a unidades menores, > 0. */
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

  const transactionInputSchema = z.object({
    type: z.enum(TRANSACTION_TYPES, { error: v.required }),
    amount: amountSchema,
    date: z.string().refine(isIsoDate, v.dateInvalid),
    categoryId: z.string().min(1, v.required).max(64),
    description: z
      .string()
      .trim()
      .max(140, v.tooLong(140))
      .nullish()
      .transform((value) => (value ? value : null)),
  });

  return { amountSchema, transactionInputSchema };
}

export type TransactionInput = z.infer<ReturnType<typeof transactionSchemas>["transactionInputSchema"]>;

// ---------- Filtros (RF-05): viven en la URL ----------

// Sin mensajes: un parámetro inválido se descarta, nunca se muestra un error.
const isoDate = z.string().refine(isIsoDate);

/** Un parámetro inválido se ignora en vez de romper la página (enlaces viejos o editados a mano). */
const lenient = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

const searchParam = z.preprocess(
  (value) => (Array.isArray(value) ? value[0] : value) || undefined,
  z.string().optional(),
);

const minorFromParam = searchParam.pipe(
  z
    .string()
    .optional()
    .transform((value) => (value ? (parseMoneyInput(value) ?? undefined) : undefined)),
);

export const transactionFiltersSchema = z
  .object({
    from: lenient(searchParam.pipe(isoDate.optional())),
    to: lenient(searchParam.pipe(isoDate.optional())),
    type: lenient(searchParam.pipe(z.enum(TRANSACTION_TYPES).optional())),
    categoryId: lenient(searchParam.pipe(z.string().max(64).optional())),
    groupId: lenient(searchParam.pipe(z.string().max(64).optional())),
    min: lenient(minorFromParam),
    max: lenient(minorFromParam),
    q: lenient(searchParam.pipe(z.string().trim().max(100).optional())),
  })
  .transform((filters) => {
    // Rango invertido: se intercambia en lugar de fallar.
    if (filters.from && filters.to && filters.from > filters.to) {
      return { ...filters, from: filters.to, to: filters.from };
    }
    return filters;
  });

export type TransactionFilters = z.infer<typeof transactionFiltersSchema>;

export function parseTransactionFilters(searchParams: Record<string, string | string[] | undefined>) {
  return transactionFiltersSchema.parse(searchParams);
}
