// Cálculos puros del progreso de una meta. Sin dependencias de Next ni de la DB.

export type GoalStatus = "upcoming" | "active" | "completed" | "overdue";

export type GoalProgress = {
  saved: number;
  remaining: number;
  /** 0–1, recortado. */
  ratio: number;
  status: GoalStatus;
  /** Días hasta la fecha límite (negativo si ya pasó). */
  daysLeft: number;
  /** Aporte mensual sugerido para llegar a tiempo; null si no aplica. */
  monthlyNeeded: number | null;
};

const DAY_MS = 86_400_000;

/** Días entre dos fechas YYYY-MM-DD (b - a), en UTC para evitar saltos de horario. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

export function computeGoalProgress(
  goal: { targetAmount: number; startDate: string; targetDate: string; saved: number },
  today: string,
): GoalProgress {
  const saved = Math.max(0, goal.saved);
  const remaining = Math.max(0, goal.targetAmount - saved);
  const ratio = goal.targetAmount > 0 ? Math.min(1, saved / goal.targetAmount) : 0;
  const daysLeft = daysBetween(today, goal.targetDate);

  let status: GoalStatus;
  if (remaining === 0) status = "completed";
  else if (daysLeft < 0) status = "overdue";
  else if (today < goal.startDate) status = "upcoming";
  else status = "active";

  let monthlyNeeded: number | null = null;
  if (status === "active" || status === "upcoming") {
    // Desde hoy (o desde el inicio, si aún no empieza) hasta la fecha límite; mínimo 1 mes.
    const from = today < goal.startDate ? goal.startDate : today;
    const months = Math.max(1, Math.ceil(daysBetween(from, goal.targetDate) / 30.44));
    monthlyNeeded = Math.ceil(remaining / months);
  }

  return { saved, remaining, ratio, status, daysLeft, monthlyNeeded };
}
