import type { TransactionType } from "@/lib";

export type TransactionDTO = {
  id: string;
  type: TransactionType;
  /** Unidades menores, siempre positivo. */
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  description: string | null;
  category: {
    id: string;
    name: string;
    color: string;
    groupId: string | null;
    groupName: string | null;
  };
};
