import { describe, expect, it } from "vitest";

import { DEFAULT_CHART_ORDER, moveChart, parseChartOrder } from "./layout";

describe("parseChartOrder", () => {
  it("sin datos o JSON inválido: orden por defecto", () => {
    expect(parseChartOrder(null)).toEqual(DEFAULT_CHART_ORDER);
    expect(parseChartOrder("{no json")).toEqual(DEFAULT_CHART_ORDER);
    expect(parseChartOrder('{"a":1}')).toEqual(DEFAULT_CHART_ORDER);
  });

  it("respeta el orden guardado, descarta desconocidos/repetidos y agrega los que faltan", () => {
    expect(parseChartOrder(JSON.stringify(["balance", "nope", "daily", "balance"]))).toEqual([
      "balance",
      "daily",
      "incomeExpense",
      "savings",
      "breakdown",
    ]);
  });
});

describe("moveChart", () => {
  const order = [...DEFAULT_CHART_ORDER];

  it("mueve hacia adelante y hacia atrás", () => {
    expect(moveChart(order, "balance", "daily")).toEqual([
      "balance",
      "daily",
      "incomeExpense",
      "savings",
      "breakdown",
    ]);
    expect(moveChart(order, "daily", "savings")).toEqual([
      "incomeExpense",
      "savings",
      "daily",
      "breakdown",
      "balance",
    ]);
  });

  it("sin cambios si el destino es el mismo", () => {
    expect(moveChart(order, "savings", "savings")).toBe(order);
  });
});
