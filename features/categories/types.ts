import type { TransactionType } from "@/lib";

export type CategoryGroupDTO = {
  id: string;
  name: string;
  color: string | null;
};

export type CategoryDTO = {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string | null;
  archived: boolean;
  groupId: string | null;
  groupName: string | null;
};
