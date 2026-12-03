import "server-only";

import { db, requireUser } from "@/lib/server";

import type { ProfileDTO } from "./types";

/** Perfil del usuario de la sesión. Sin caché: se lee poco y debe reflejar la sesión. */
export async function getProfile(): Promise<ProfileDTO> {
  const user = await requireUser();
  const row = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      name: true,
      email: true,
      image: true,
      currency: true,
      createdAt: true,
      accounts: { select: { provider: true } },
      _count: { select: { transactions: true, categories: true } },
    },
  });
  return {
    name: row.name,
    email: row.email,
    image: row.image,
    currency: row.currency,
    createdAt: row.createdAt.toISOString(),
    providers: row.accounts.map((a) => a.provider),
    transactionCount: row._count.transactions,
    categoryCount: row._count.categories,
  };
}
