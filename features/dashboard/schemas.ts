import { z } from "zod";

import { isIsoDate, monthRange, toIsoDate, toMonthKey } from "@/lib";

const param = z.preprocess((v) => (Array.isArray(v) ? v[0] : v) || undefined, z.string().optional());
const isoParam = param.pipe(z.string().refine(isIsoDate).optional()).catch(undefined);
const monthParam = param
  .pipe(
    z
      .string()
      .refine((value) => isIsoDate(`${value}-01`))
      .optional(),
  )
  .catch(undefined);

export const MONTH_PRESETS = [3, 6, 12] as const;
export const DEFAULT_MONTHS = 6;

export type DashboardPeriod = {
  from: string;
  to: string;
  by: "category" | "group";
  /** Preset activo, o `null` si hay un mes elegido o un rango personalizado (from/to en la URL). */
  months: (typeof MONTH_PRESETS)[number] | null;
  /** Mes elegido (YYYY-MM), o `null` si el periodo es un preset o un rango. */
  month: string | null;
};

/**
 * Periodo del dashboard desde la URL. Por defecto: últimos 6 meses, incluido el actual.
 * `?months=3|6|12` elige un preset; `?month=YYYY-MM`, un solo mes (no futuro); `?from=&to=` define un
 * rango propio. Prioridad: from/to, month, months.
 * `today` se inyecta para que la función sea pura y testeable.
 */
export function parseDashboardPeriod(
  searchParams: Record<string, string | string[] | undefined>,
  today: Date,
): DashboardPeriod {
  const parsed = z
    .object({
      from: isoParam,
      to: isoParam,
      month: monthParam,
      by: param.pipe(z.enum(["category", "group"]).optional()).catch(undefined),
      months: param
        .pipe(z.enum(["3", "6", "12"]).optional())
        .transform((value) => (value ? (Number(value) as (typeof MONTH_PRESETS)[number]) : undefined))
        .catch(undefined),
    })
    .parse(searchParams);

  const by = parsed.by ?? "category";
  const isCustom = Boolean(parsed.from || parsed.to);

  if (!isCustom && parsed.month && parsed.month <= toMonthKey(today)) {
    return { ...monthRange(`${parsed.month}-01`), by, months: null, month: parsed.month };
  }

  const months = isCustom ? null : (parsed.months ?? DEFAULT_MONTHS);

  const currentMonth = monthRange(toIsoDate(today));
  const presetFrom = toIsoDate(
    new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - ((months ?? DEFAULT_MONTHS) - 1), 1)),
  );

  let from = parsed.from ?? presetFrom;
  let to = parsed.to ?? currentMonth.to;
  if (from > to) [from, to] = [to, from];

  return { from, to, by, months, month: null };
}
