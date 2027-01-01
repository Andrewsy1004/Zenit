// Fechas "de calendario" (sin hora) como strings ISO YYYY-MM-DD. Funciones puras.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && toIsoDate(date) === value;
}

/** Date (interpretada en UTC, como la guarda Postgres `@db.Date`) a YYYY-MM-DD. */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Fecha de hoy (YYYY-MM-DD) en la zona horaria dada (por defecto Colombia). */
export function todayIso(timeZone = "America/Bogota", now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function fromIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

/** Clave de mes YYYY-MM. */
export function toMonthKey(value: string | Date): string {
  return (typeof value === "string" ? value : toIsoDate(value)).slice(0, 7);
}

/** Mes a `delta` meses de `monthKey` (YYYY-MM): shiftMonth("2027-01", -1) -> "2026-12". */
export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  return toMonthKey(new Date(Date.UTC(y, m - 1 + delta, 1)));
}

/** Primer y último día del mes de `reference` (YYYY-MM-DD). */
export function monthRange(reference: string): { from: string; to: string } {
  const [y, m] = reference.split("-").map(Number);
  const from = new Date(Date.UTC(y, m - 1, 1));
  const to = new Date(Date.UTC(y, m, 0));
  return { from: toIsoDate(from), to: toIsoDate(to) };
}

/** Lista de claves YYYY-MM entre dos fechas, inclusive. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  let [y, m] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

/** Suma `days` días (puede ser negativo) a una fecha YYYY-MM-DD. */
export function addDays(value: string, days: number): string {
  const date = fromIsoDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoDate(date);
}

/** Lista de días YYYY-MM-DD entre dos fechas, inclusive. */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) out.push(day);
  return out;
}

export function formatDate(value: string, locale = "es-CO"): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(fromIsoDate(value));
}

/** "2026-07" -> "jul de 2026"; con `short` -> "jul 26" (ejes de gráficos). */
export function formatMonth(monthKey: string, options: { short?: boolean } = {}, locale = "es-CO"): string {
  const [y, m] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, 1));
  if (options.short) {
    const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" })
      .format(date)
      .replace(".", "");
    return `${month} ${String(y).slice(2)}`;
  }
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" })
    .format(date)
    .replace(".", "");
}

/** "2026-12-08" -> "8 dic" (ejes de gráficos diarios). */
export function formatDay(value: string, locale = "es-CO"): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" })
    .format(fromIsoDate(value))
    .replace(".", "");
}

/** "2026-12-08" -> "mar" (día de la semana corto). */
export function formatWeekday(value: string, locale = "es-CO"): string {
  return new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" })
    .format(fromIsoDate(value))
    .replace(".", "");
}

/** Días del mes de una clave YYYY-MM. */
export function daysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
