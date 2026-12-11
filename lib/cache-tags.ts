// Tags de caché por usuario. Solo ids estables (los tags se guardan en texto plano).
export const cacheTags = {
  categories: (userId: string) => `categories:${userId}`,
  transactions: (userId: string) => `transactions:${userId}`,
  goals: (userId: string) => `goals:${userId}`,
  habits: (userId: string) => `habits:${userId}`,
} as const;
