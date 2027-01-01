import { describe, expect, it } from "vitest";

import { formatWeekday, isIsoDate, monthRange, monthsBetween, shiftMonth, todayIso } from "./dates";

describe("dates", () => {
  it("valida fechas ISO reales", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("26-2-1")).toBe(false);
  });

  it("calcula el rango de un mes", () => {
    expect(monthRange("2028-02-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });

  it("desplaza meses cruzando año", () => {
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-06", 0)).toBe("2026-06");
  });

  it("lista meses entre dos fechas cruzando año", () => {
    expect(monthsBetween("2026-11-15", "2027-02-01")).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
});

describe("formatWeekday", () => {
  it("usa el día UTC y quita el punto final", () => {
    expect(formatWeekday("2026-12-31", "en-US")).toBe("Thu");
    expect(formatWeekday("2026-12-31", "es-CO")).toBe("jue");
  });
});

describe("todayIso", () => {
  it("usa la fecha de Colombia, no UTC", () => {
    expect(todayIso("America/Bogota", new Date("2026-12-16T02:00:00Z"))).toBe("2026-12-15");
    expect(todayIso("America/Bogota", new Date("2026-12-16T05:00:00Z"))).toBe("2026-12-16");
  });
});
