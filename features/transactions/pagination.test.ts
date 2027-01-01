import { describe, expect, it } from "vitest";

import { pageHref, paginate, parsePage } from "./pagination";

describe("parsePage", () => {
  it("acepta enteros positivos y descarta lo demás", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage(["2", "5"])).toBe(2);
    for (const value of [undefined, "", "0", "-1", "1.5", "abc", "99999999999999"]) {
      expect(parsePage(value)).toBe(1);
    }
  });
});

describe("paginate", () => {
  it("calcula el rango de cada página", () => {
    expect(paginate(25, 1, 10)).toEqual({ page: 1, pageCount: 3, total: 25, from: 1, to: 10 });
    expect(paginate(25, 3, 10)).toEqual({ page: 3, pageCount: 3, total: 25, from: 21, to: 25 });
    expect(paginate(20, 2, 10)).toMatchObject({ pageCount: 2, from: 11, to: 20 });
  });

  it("acota una página que ya no existe", () => {
    expect(paginate(20, 3, 10)).toMatchObject({ page: 2, from: 11, to: 20 });
  });

  it("sin movimientos", () => {
    expect(paginate(0, 4, 10)).toEqual({ page: 1, pageCount: 1, total: 0, from: 0, to: 0 });
  });
});

describe("pageHref", () => {
  it("conserva los filtros y omite page en la primera", () => {
    const params = { q: "pago dec", type: "EXPENSE", min: "", page: "2" };
    expect(pageHref("/movimientos", params, 3)).toBe("/movimientos?q=pago+dec&type=EXPENSE&page=3");
    expect(pageHref("/movimientos", params, 1)).toBe("/movimientos?q=pago+dec&type=EXPENSE");
    expect(pageHref("/movimientos", {}, 1)).toBe("/movimientos");
  });
});
