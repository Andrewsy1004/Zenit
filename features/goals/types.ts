export type GoalContributionDTO = {
  id: string;
  /** Unidades menores. Positivo = aporte, negativo = retiro. */
  amount: number;
  date: string;
  note: string | null;
};

export type GoalDTO = {
  id: string;
  name: string;
  description: string | null;
  targetAmount: number;
  startDate: string;
  targetDate: string;
  color: string;
  /** Suma de aportes (unidades menores). */
  saved: number;
  /** Más recientes primero. */
  contributions: GoalContributionDTO[];
};
