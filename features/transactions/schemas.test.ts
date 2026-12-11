import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib";

import { parseTransactionFilters, transactionSchemas } from "./schemas";
import { buildTransactionWhere } from "./where";

const { transactionInputSchema } = transactionSchemas(getDictionary("es"));

describe("transactionInputSchema", () => {
  const base = { type: "EXPENSE", amount: "1.250.000", date: "2026-12-02", categoryId: "c1" };

  it("convierte el monto a unidades menores y vacía la descripción opcional", () => {
    expect(transactionInputSchema.parse({ ...base, description: "" })).toEqual({
      ...base,
      amount: 125_000_000,
      description: null,
    });
  });

  it.each(["0", "-5", "abc"])("rechaza monto %s", (amount) => {
    expect(transactionInputSchema.safeParse({ ...base, amount }).success).toBe(false);
  });

  it("rechaza fecha imposible", () => {
    expect(transactionInputSchema.safeParse({ ...base, date: "2026-02-30" }).success).toBe(false);
  });
});

describe("filtros desde la URL", () => {
  it("ignora parámetros inválidos sin fallar", () => {
    expect(parseTransactionFilters({ type: "OTRO", from: "ayer", min: "x", q: "  café " })).toEqual({
      from: undefined,
      to: undefined,
      type: undefined,
      categoryId: undefined,
      groupId: undefined,
      min: undefined,
      max: undefined,
      q: "café",
    });
  });

  it("intercambia rango invertido y toma el primer valor repetido", () => {
    const f = parseTransactionFilters({ from: "2026-12-31", to: "2026-01-01", type: ["INCOME", "EXPENSE"] });
    expect([f.from, f.to, f.type]).toEqual(["2026-01-01", "2026-12-31", "INCOME"]);
  });

  it("siempre acota la consulta por usuario", () => {
    const where = buildTransactionWhere("u1", parseTransactionFilters({ min: "1.000", groupId: "g1" }));
    expect(where.userId).toBe("u1");
    expect(where.amount).toEqual({ gte: BigInt(100_000), lte: undefined });
    expect(where.category).toEqual({ groupId: "g1" });
  });
});
