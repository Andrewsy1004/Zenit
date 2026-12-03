export type ProfileDTO = {
  name: string | null;
  email: string | null;
  image: string | null;
  currency: string;
  /** ISO 8601. */
  createdAt: string;
  providers: string[];
  transactionCount: number;
  categoryCount: number;
};
