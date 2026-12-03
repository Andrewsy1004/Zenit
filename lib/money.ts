// Dinero en unidades menores (centavos) como enteros. Funciones puras, sin dependencias de Next.

export const DEFAULT_CURRENCY = "COP";
export const DEFAULT_LOCALE = "es-CO";

const MINOR_UNITS = 100;

/** Convierte unidades menores a texto con formato de moneda. */
export function formatMoney(
  amountMinor: number,
  currency: string = DEFAULT_CURRENCY,
  locale: string = DEFAULT_LOCALE,
): string {
  const value = amountMinor / MINOR_UNITS;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Lee lo que escribe el usuario (formato es-CO: "1.250.000,50" o "1250000")
 * y devuelve unidades menores, o `null` si no es un número válido.
 */
export function parseMoneyInput(input: string): number | null {
  const cleaned = input.replace(/[\s$]/g, "").replace(/COP/i, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(cleaned)) return null;
  const normalized = cleaned.replace(/\./g, "").replace(",", ".");
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * MINOR_UNITS);
}

/** Unidades menores a número decimal editable (para precargar un input). */
export function toMajorUnits(amountMinor: number): number {
  return amountMinor / MINOR_UNITS;
}

/** Formato corto para ejes de gráficos: "$ 8,5 M", "$ 950 mil". */
export function formatMoneyCompact(
  amountMinor: number,
  currency: string = DEFAULT_CURRENCY,
  locale: string = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amountMinor / MINOR_UNITS);
}
