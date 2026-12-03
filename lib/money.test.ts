import { describe, expect, it } from "vitest";

import { formatMoney, parseMoneyInput } from "./money";

describe("parseMoneyInput", () => {
  it.each([
    ["150000", 15_000_000],
    ["1.250.000", 125_000_000],
    ["1.250.000,5", 125_000_050],
    ["1250000,75", 125_000_075],
    ["$ 2.000", 200_000],
    ["0", 0],
  ])("%s -> %i", (input, expected) => {
    expect(parseMoneyInput(input)).toBe(expected);
  });

  it.each(["", "abc", "1,2,3", "12.34", "1.2345", "-500", "1.000,123"])("rechaza %s", (input) => {
    expect(parseMoneyInput(input)).toBeNull();
  });
});

describe("formatMoney", () => {
  it("formatea COP sin decimales cuando son enteros", () => {
    expect(formatMoney(125_000_000).replace(/\s/g, " ")).toMatch(/1\.250\.000/);
    expect(formatMoney(125_000_000)).not.toMatch(/,00/);
  });

  it("muestra centavos cuando existen", () => {
    expect(formatMoney(125_000_050)).toMatch(/,50/);
  });
});
