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
  archived: boolean;
  /** YYYY-MM-DD de creación. */
  createdAt: string;
  /** Más recientes primero; como máximo uno por día. */
  checkIns: HabitCheckInDTO[];
};
