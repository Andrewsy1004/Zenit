// Orden de los gráficos del resumen, elegido por la persona. Funciones puras (cubiertas con Vitest).

export const CHART_IDS = ["daily", "incomeExpense", "savings", "breakdown", "balance"] as const;
export type ChartId = (typeof CHART_IDS)[number];

export const DEFAULT_CHART_ORDER: readonly ChartId[] = CHART_IDS;

export const CHART_ORDER_STORAGE_KEY = "zenit-dashboard-order";

const isChartId = (value: unknown): value is ChartId => CHART_IDS.includes(value as ChartId);

/**
 * Lee el orden guardado (JSON) de forma tolerante: descarta ids desconocidos o repetidos y
 * agrega al final los gráficos nuevos que aún no estaban en el orden guardado.
 */
export function parseChartOrder(raw: string | null): ChartId[] {
  let stored: unknown;
  try {
    stored = raw ? JSON.parse(raw) : null;
  } catch {
    stored = null;
  }
  const order = Array.isArray(stored) ? [...new Set(stored.filter(isChartId))] : [];
  return [...order, ...DEFAULT_CHART_ORDER.filter((id) => !order.includes(id))];
}

/** Mueve `active` a la posición de `over`. Devuelve el mismo orden si alguno no existe. */
export function moveChart(order: ChartId[], active: ChartId, over: ChartId): ChartId[] {
  const from = order.indexOf(active);
  const to = order.indexOf(over);
  if (from === -1 || to === -1 || from === to) return order;
  const next = [...order];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
