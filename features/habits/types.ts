export type HabitCheckInDTO = {
  id: string;
  /** YYYY-MM-DD. */
  date: string;
  minutes: number;
  comment: string | null;
};

export type HabitDTO = {
  id: string;
  name: string;
  description: string | null;
  color: string;
  targetMinutes: number | null;
  /** Días programados, ordenados (0 = domingo, como getUTCDay). Nunca vacío. */
  scheduleDays: number[];
  archived: boolean;
  /** YYYY-MM-DD de creación. */
  createdAt: string;
  /** Más recientes primero; como máximo uno por día. */
  checkIns: HabitCheckInDTO[];
};
