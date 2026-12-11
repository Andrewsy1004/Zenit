// Métricas de hábitos. Funciones puras sobre fechas YYYY-MM-DD (UTC, como el resto de la app).
import { addDays, daysBetween, fromIsoDate } from "@/lib";

type DatedMinutes = { date: string; minutes: number };

/**
 * Días seguidos con registro que terminan hoy. Si hoy aún no hay registro, la racha
 * sigue viva desde ayer (el día no ha terminado).
 */
export function currentStreak(dates: Iterable<string>, today: string): number {
  const set = new Set(dates);
  let day = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/** Racha más larga de días consecutivos con registro. */
export function longestStreak(dates: Iterable<string>): number {
  const sorted = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of sorted) {
    run = prev !== null && addDays(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}

/** Minutos por día entre `from` y `to` (inclusive), con 0 en los días sin registro. */
export function minutesPerDay(checkIns: DatedMinutes[], from: string, to: string): number[] {
  const byDay = new Map<string, number>();
  for (const c of checkIns) byDay.set(c.date, (byDay.get(c.date) ?? 0) + c.minutes);
  return daysBetween(from, to).map((day) => byDay.get(day) ?? 0);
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

/** Fracción [0, 1] de días con registro entre `from` y `to` (inclusive). */
export function completionRate(dates: Iterable<string>, from: string, to: string): number {
  const days = daysBetween(from, to);
  if (days.length === 0) return 0;
  const set = new Set(dates);
  return days.filter((day) => set.has(day)).length / days.length;
}

/** "1 h 30 min", "45 min". */
export function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
