// Métricas de hábitos. Funciones puras sobre fechas YYYY-MM-DD (UTC, como el resto de la app).
import { addDays, type Dictionary, daysBetween, fromIsoDate, monthRange, toIsoDate, toMonthKey } from "@/lib";

type DatedMinutes = { date: string; minutes: number };
type Schedule = readonly number[];

/** Todos los días de la semana (0 = domingo, como getUTCDay). */
export const ALL_DAYS: Schedule = [0, 1, 2, 3, 4, 5, 6];

/** Días en orden de semana lunes a domingo, para mostrar. */
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

/** 0 = domingo ... 6 = sábado. */
export function dayOfWeek(date: string): number {
  return fromIsoDate(date).getUTCDay();
}

export function isScheduled(date: string, schedule: Schedule = ALL_DAYS): boolean {
  return schedule.includes(dayOfWeek(date));
}

/** "Todos los días" o "L · W · V". */
export function formatSchedule(schedule: Schedule, msg: Dictionary["habits"]): string {
  const set = new Set(schedule);
  if (ALL_DAYS.every((d) => set.has(d))) return msg.everyDay;
  return MONDAY_FIRST.filter((d) => set.has(d))
    .map((d) => msg.weekdayShort[d])
    .join(" · ");
}

/**
 * Días programados seguidos con registro que terminan hoy. Los días no programados se saltan
 * (ni suman ni cortan). Si hoy está programado y aún no hay registro, la racha sigue viva
 * desde el día programado anterior (el día no ha terminado).
 */
export function currentStreak(dates: Iterable<string>, today: string, schedule: Schedule = ALL_DAYS): number {
  const set = new Set(dates);
  const days = new Set(schedule);
  if (days.size === 0) return 0;
  let day = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  // Con al menos un día programado por semana, un hueco programado aparece en <= 7 pasos.
  for (;;) {
    if (days.has(dayOfWeek(day))) {
      if (!set.has(day)) break;
      streak += 1;
    }
    day = addDays(day, -1);
  }
  return streak;
}

/** Racha más larga de días programados consecutivos con registro. */
export function longestStreak(dates: Iterable<string>, schedule: Schedule = ALL_DAYS): number {
  const days = new Set(schedule);
  const sorted = [...new Set(dates)].filter((d) => days.has(dayOfWeek(d))).sort();
  if (sorted.length === 0) return 0;
  const set = new Set(sorted);
  let best = 0;
  let run = 0;
  for (const day of daysBetween(sorted[0], sorted[sorted.length - 1])) {
    if (!days.has(dayOfWeek(day))) continue;
    run = set.has(day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Minutos por día entre `from` y `to` (inclusive), con 0 en los días sin registro. */
export function minutesPerDay(checkIns: DatedMinutes[], from: string, to: string): number[] {
  const byDay = new Map<string, number>();
  for (const c of checkIns) byDay.set(c.date, (byDay.get(c.date) ?? 0) + c.minutes);
  return daysBetween(from, to).map((day) => byDay.get(day) ?? 0);
}

/** Etiquetas cortas de lunes a domingo (calendario, selector de días). */
export function weekdaysMondayFirst(msg: Dictionary["habits"]): string[] {
  return MONDAY_FIRST.map((d) => msg.weekdayShort[d]);
}

/** Lunes de la semana de `date`. */
export function weekStart(date: string): string {
  const dow = fromIsoDate(date).getUTCDay(); // 0 = domingo
  return addDays(date, -((dow + 6) % 7));
}

/** Minutos por semana (lunes a domingo) de las últimas `weeks` semanas hasta la de `today`. */
export function minutesPerWeek(
  checkIns: DatedMinutes[],
  today: string,
  weeks: number,
): { weeks: string[]; values: number[] } {
  const last = weekStart(today);
  const starts = Array.from({ length: weeks }, (_, i) => addDays(last, -7 * (weeks - 1 - i)));
  const index = new Map(starts.map((s, i) => [s, i]));
  const values = starts.map(() => 0);
  for (const c of checkIns) {
    const i = index.get(weekStart(c.date));
    if (i !== undefined) values[i] += c.minutes;
  }
  return { weeks: starts, values };
}

/** Fracción [0, 1] de días programados con registro entre `from` y `to` (inclusive). */
export function completionRate(
  dates: Iterable<string>,
  from: string,
  to: string,
  schedule: Schedule = ALL_DAYS,
): number {
  const days = daysBetween(from, to).filter((day) => isScheduled(day, schedule));
  if (days.length === 0) return 0;
  const set = new Set(dates);
  return days.filter((day) => set.has(day)).length / days.length;
}

/** Periodo del mapa de actividad. */
export type ActivityView = "year" | "month";

/** Primer y último día del año o mes que contiene `anchor`. */
export function periodRange(view: ActivityView, anchor: string): { from: string; to: string } {
  if (view === "month") return monthRange(anchor);
  const year = anchor.slice(0, 4);
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

/** Primer día del periodo `step` años o meses antes (negativo) o después de `anchor`. */
export function shiftPeriod(view: ActivityView, anchor: string, step: number): string {
  const [y, m] = anchor.split("-").map(Number);
  return view === "year" ? `${y + step}-01-01` : toIsoDate(new Date(Date.UTC(y, m - 1 + step, 1)));
}

/** "2026" o "diciembre de 2026" para el periodo que empieza en `from`. */
export function formatPeriod(view: ActivityView, from: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    ...(view === "month" ? { month: "long" } : {}),
    timeZone: "UTC",
  }).format(fromIsoDate(from));
}

/** Minutos totales y número de hábitos con registro por día, sumando varias listas. */
export function activityByDay(lists: DatedMinutes[][]): Map<string, { minutes: number; count: number }> {
  const out = new Map<string, { minutes: number; count: number }>();
  for (const list of lists) {
    const seen = new Set<string>();
    for (const c of list) {
      const cur = out.get(c.date) ?? { minutes: 0, count: 0 };
      cur.minutes += c.minutes;
      if (!seen.has(c.date)) {
        cur.count += 1;
        seen.add(c.date);
      }
      out.set(c.date, cur);
    }
  }
  return out;
}

/** Agrupa registros ya ordenados por mes (YYYY-MM), conservando el orden, con el total de minutos. */
export function groupByMonth<T extends DatedMinutes>(
  checkIns: readonly T[],
): { month: string; minutes: number; items: T[] }[] {
  const groups: { month: string; minutes: number; items: T[] }[] = [];
  for (const c of checkIns) {
    const month = toMonthKey(c.date);
    let group = groups.at(-1);
    if (group?.month !== month) {
      group = { month, minutes: 0, items: [] };
      groups.push(group);
    }
    group.minutes += c.minutes;
    group.items.push(c);
  }
  return groups;
}

/** "1 h 30 min", "45 min". */
export function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
