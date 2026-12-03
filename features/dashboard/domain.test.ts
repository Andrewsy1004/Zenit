import { describe, expect, it } from "vitest";

import {
  bucketByMonth,
  breakdown,
  cumulativeBalance,
  foldSlices,
  monthClose,
  monthlySeries,
  summarize,
  UNGROUPED_KEY,
  type CategoryTotal,
  type MonthPoint,
} from "./domain";
import { parseDashboardPeriod } from "./schemas";

const rows: CategoryTotal[] = [
  {
    categoryId: "rent",
    name: "Arriendo",
    color: "#f00",
    groupId: "home",
    groupName: "Hogar",
    type: "EXPENSE",
    total: 1000,
  },
  {
    categoryId: "power",
    name: "Servicios",
    color: "#0f0",
    groupId: "home",
    groupName: "Hogar",
    type: "EXPENSE",
    total: 300,
  },
  {
    categoryId: "food",
    name: "Comida",
    color: "#00f",
    groupId: null,
    groupName: null,
    type: "EXPENSE",
    total: 500,
  },
  {
    categoryId: "salary",
    name: "Salario",
    color: "#0ff",
    groupId: null,
    groupName: null,
    type: "INCOME",
    total: 5000,
  },
];

describe("summarize", () => {
  it("balance = ingresos − gastos", () => {
    expect(
      summarize([
        { type: "INCOME", total: 5000 },
        { type: "EXPENSE", total: 1800 },
      ]),
    ).toEqual({ income: 5000, expense: 1800, balance: 3200 });
  });
});

describe("breakdown", () => {
  it("por categoría, solo del tipo pedido, ordenado desc", () => {
    const slices = breakdown(rows, { type: "EXPENSE", by: "category", ungroupedLabel: "Sin grupo" });
    expect(slices.map((s) => [s.key, s.total])).toEqual([
      ["rent", 1000],
      ["food", 500],
      ["power", 300],
    ]);
  });

  it("por grupo, juntando categorías sin grupo", () => {
    const slices = breakdown(rows, { type: "EXPENSE", by: "group", ungroupedLabel: "Sin grupo" });
    expect(slices).toEqual([
      { key: "home", label: "Hogar", color: "#f00", total: 1300 },
      { key: UNGROUPED_KEY, label: "Sin grupo", color: "#94a3b8", total: 500 },
    ]);
  });
});

describe("series", () => {
  it("rellena meses vacíos y acumula desde el saldo inicial", () => {
    const series = monthlySeries(
      ["2026-01", "2026-02", "2026-03"],
      [
        { month: "2026-01", type: "INCOME", total: 100 },
        { month: "2026-01", type: "EXPENSE", total: 40 },
        { month: "2026-03", type: "EXPENSE", total: 30 },
        { month: "2025-12", type: "INCOME", total: 999 },
      ],
    );
    expect(series).toEqual([
      { month: "2026-01", income: 100, expense: 40, balance: 60 },
      { month: "2026-02", income: 0, expense: 0, balance: 0 },
      { month: "2026-03", income: 0, expense: 30, balance: -30 },
    ]);
    expect(cumulativeBalance(series, 10).map((p) => p.balance)).toEqual([70, 70, 40]);
  });
});

describe("parseDashboardPeriod", () => {
  const today = new Date(Date.UTC(2026, 11, 2));

  it("por defecto: últimos 6 meses incluido el actual", () => {
    expect(parseDashboardPeriod({}, today)).toEqual({
      from: "2026-07-01",
      to: "2026-12-31",
      by: "category",
      months: 6,
    });
  });

  it("ignora valores inválidos e intercambia rangos invertidos", () => {
    expect(parseDashboardPeriod({ from: "2026-05-01", to: "2026-01-01", by: "nope" }, today)).toEqual({
      from: "2026-01-01",
      to: "2026-05-01",
      by: "category",
      months: null,
    });
  });

  it("acepta presets 3/6/12 y descarta otros", () => {
    expect(parseDashboardPeriod({ months: "12" }, today)).toMatchObject({ from: "2026-01-01", months: 12 });
    expect(parseDashboardPeriod({ months: "5" }, today)).toMatchObject({ from: "2026-07-01", months: 6 });
  });
});

describe("monthClose", () => {
  const series: MonthPoint[] = [
    { month: "2026-11", income: 1000, expense: 800, balance: 200 },
    { month: "2026-12", income: 1000, expense: 300, balance: 700 },
  ];

  it("mes en curso: proyecta con el patrón del mes anterior y compara a la misma fecha", () => {
    // Noviembre al día 10: entró todo (1000) y salieron 250; después salieron 550 más.
    const close = monthClose(series, "2026-12-10", { income: 1000, expense: 250 })!;
    expect(close).toMatchObject({
      month: "2026-12",
      isCurrent: true,
      savings: 700,
      savingsRate: 0.7,
      daysElapsed: 10,
      daysInMonth: 31,
      projectedExpense: 850,
      projectedSavings: 150,
      previous: { month: "2026-11", savings: 200 },
    });
    expect(close.expenseChange).toBeCloseTo(0.2);
  });

  it("no extrapola gastos fijos de inicio de mes como si fueran diarios", () => {
    // Arriendo de 600 el día 3: el ritmo lineal daría 6200; con el patrón previo, 600 + 200.
    const close = monthClose(
      [
        { month: "2026-11", income: 1000, expense: 800, balance: 200 },
        { month: "2026-12", income: 1000, expense: 600, balance: 400 },
      ],
      "2026-12-03",
      { income: 1000, expense: 600 },
    )!;
    expect(close).toMatchObject({ projectedExpense: 800, projectedSavings: 200 });
  });

  it("sin mes anterior usa el ritmo diario", () => {
    const close = monthClose([{ month: "2026-12", income: 1000, expense: 300, balance: 700 }], "2026-12-10")!;
    expect(close).toMatchObject({ projectedExpense: 930, projectedSavings: 70 });
  });

  it("periodo pasado: usa el último mes sin proyección", () => {
    const close = monthClose(series, "2027-03-01")!;
    expect(close).toMatchObject({
      month: "2026-12",
      isCurrent: false,
      projectedExpense: null,
      daysElapsed: 31,
    });
    expect(close.expenseChange).toBeCloseTo(-0.625);
  });

  it("detecta cuando se gastó más de lo que entró", () => {
    const close = monthClose([{ month: "2026-12", income: 0, expense: 50, balance: -50 }], "2026-12-31")!;
    expect(close).toMatchObject({ savings: -50, savingsRate: null, previous: null, expenseChange: null });
  });
});

describe("foldSlices", () => {
  it("junta las porciones menores en Otros", () => {
    const slices = [5, 4, 3, 2, 1].map((n) => ({ key: `k${n}`, label: `L${n}`, color: "#000", total: n }));
    expect(foldSlices(slices, 3, "Otros").map((s) => [s.label, s.total])).toEqual([
      ["L5", 5],
      ["L4", 4],
      ["Otros", 6],
    ]);
    expect(foldSlices(slices, 5, "Otros")).toHaveLength(5);
  });
});

describe("bucketByMonth", () => {
  it("suma por mes y tipo, ordenado por mes", () => {
    const result = bucketByMonth([
      { date: new Date("2026-02-10T00:00:00Z"), type: "EXPENSE", total: 50 },
      { date: new Date("2026-01-05T00:00:00Z"), type: "INCOME", total: 100 },
      { date: new Date("2026-02-20T00:00:00Z"), type: "EXPENSE", total: 25 },
    ]);
    expect(result).toEqual([
      { month: "2026-01", type: "INCOME", total: 100 },
      { month: "2026-02", type: "EXPENSE", total: 75 },
    ]);
  });
});
