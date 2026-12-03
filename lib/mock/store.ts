import "server-only";

import { toIsoDate } from "../dates";
import type { TransactionType } from "../transaction-type";

// MODO DEMO: "base de datos" en memoria con datos de ejemplo de los últimos 6 meses.
// Se reinicia al reiniciar el servidor. Borrar esta carpeta cuando Neon esté conectado.

export const DEMO_USER = {
  id: "demo-user",
  name: "Usuario demo",
  email: "demo@zenit.local",
  image: null,
} as const;

export type MockGroup = { id: string; userId: string; name: string; color: string | null };

export type MockCategory = {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string | null;
  archived: boolean;
  groupId: string | null;
};

export type MockTransaction = {
  id: string;
  userId: string;
  type: TransactionType;
  /** Unidades menores (centavos). */
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  description: string | null;
  categoryId: string;
  createdAt: number;
};

type Store = { groups: MockGroup[]; categories: MockCategory[]; transactions: MockTransaction[] };

let counter = 0;
export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}`;

/** Generador pseudoaleatorio determinista: los mismos datos en cada arranque. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2 ** 31;
    return state / 2 ** 31;
  };
}

function seed(): Store {
  const u = DEMO_USER.id;
  const groups: MockGroup[] = [
    { id: "grp_hogar", userId: u, name: "Hogar", color: "#6366f1" },
    { id: "grp_transporte", userId: u, name: "Transporte", color: "#f59e0b" },
    { id: "grp_ocio", userId: u, name: "Ocio", color: "#ec4899" },
  ];

  const cat = (id: string, name: string, type: TransactionType, color: string, groupId: string | null = null): MockCategory => ({
    id,
    userId: u,
    name,
    type,
    color,
    icon: null,
    archived: false,
    groupId,
  });

  const categories: MockCategory[] = [
    cat("cat_salario", "Salario", "INCOME", "#10b981"),
    cat("cat_freelance", "Freelance", "INCOME", "#14b8a6"),
    cat("cat_arriendo", "Arriendo", "EXPENSE", "#6366f1", "grp_hogar"),
    cat("cat_servicios", "Servicios", "EXPENSE", "#8b5cf6", "grp_hogar"),
    cat("cat_mercado", "Mercado", "EXPENSE", "#22c55e"),
    cat("cat_gasolina", "Gasolina", "EXPENSE", "#f59e0b", "grp_transporte"),
    cat("cat_taxi", "Taxi y apps", "EXPENSE", "#f97316", "grp_transporte"),
    cat("cat_restaurantes", "Restaurantes", "EXPENSE", "#ec4899", "grp_ocio"),
    cat("cat_streaming", "Streaming", "EXPENSE", "#e11d48", "grp_ocio"),
  ];

  const rand = random(42);
  const between = (min: number, max: number) => Math.round((min + rand() * (max - min)) / 1000) * 1000 * 100;
  const transactions: MockTransaction[] = [];
  const now = new Date();

  for (let back = 5; back >= 0; back--) {
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() - back;
    const lastDay = back === 0 ? now.getUTCDate() : new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const add = (categoryId: string, type: TransactionType, amount: number, day: number, description: string | null) => {
      if (day > lastDay) return;
      const date = toIsoDate(new Date(Date.UTC(year, month, day)));
      transactions.push({ id: newId("tx"), userId: u, type, amount, date, description, categoryId, createdAt: Date.now() });
    };

    add("cat_salario", "INCOME", 850_000_000, 1, "Nómina");
    if (rand() > 0.4) add("cat_freelance", "INCOME", between(600_000, 2_500_000), 15, "Proyecto freelance");
    add("cat_arriendo", "EXPENSE", 220_000_000, 3, "Arriendo apartamento");
    add("cat_servicios", "EXPENSE", between(280_000, 420_000), 8, "Luz, agua y gas");
    add("cat_servicios", "EXPENSE", 9_000_000, 10, "Internet");
    for (const day of [2, 9, 16, 23]) add("cat_mercado", "EXPENSE", between(180_000, 450_000), day, "Mercado semanal");
    for (const day of [5, 19]) add("cat_gasolina", "EXPENSE", between(120_000, 180_000), day, null);
    for (const day of [6, 12, 21, 27]) add("cat_taxi", "EXPENSE", between(15_000, 45_000), day, null);
    for (const day of [7, 14, 28]) add("cat_restaurantes", "EXPENSE", between(60_000, 220_000), day, "Cena");
    add("cat_streaming", "EXPENSE", 4_490_000, 11, "Suscripciones");
  }

  return { groups, categories, transactions };
}

// En globalThis para sobrevivir al hot reload en desarrollo.
const globalForMock = globalThis as unknown as { zenitMockDb?: Store };
export const mockDb: Store = (globalForMock.zenitMockDb ??= seed());

/** Error con la misma forma que los de Prisma, para reutilizar lib/db-errors. */
export function prismaLikeError(code: "P2002" | "P2003"): Error & { code: string } {
  return Object.assign(new Error(`Mock ${code}`), { code });
}
