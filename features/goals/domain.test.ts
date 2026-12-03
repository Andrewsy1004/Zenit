import { describe, expect, it } from "vitest";

import { computeGoalProgress, daysBetween } from "./domain";

const base = { targetAmount: 1_200_000_00, startDate: "2026-01-01", targetDate: "2026-12-31", saved: 0 };

describe("daysBetween", () => {
  it("cuenta días calendario", () => {
    expect(daysBetween("2026-03-01", "2026-03-31")).toBe(30);
    expect(daysBetween("2026-03-31", "2026-03-01")).toBe(-30);
  });
});

describe("computeGoalProgress", () => {
  it("meta en curso: ratio, faltante y aporte mensual", () => {
    const p = computeGoalProgress({ ...base, saved: 300_000_00 }, "2026-07-01");
    expect(p.status).toBe("active");
    expect(p.ratio).toBeCloseTo(0.25);
    expect(p.remaining).toBe(900_000_00);
    expect(p.daysLeft).toBe(183);
    // 183 días ≈ 7 meses (redondeo hacia arriba).
    expect(p.monthlyNeeded).toBe(Math.ceil(900_000_00 / 7));
  });

  it("cumplida cuando el ahorro alcanza el objetivo, aunque se pase", () => {
    const p = computeGoalProgress({ ...base, saved: 1_500_000_00 }, "2026-07-01");
    expect(p.status).toBe("completed");
    expect(p.ratio).toBe(1);
    expect(p.remaining).toBe(0);
    expect(p.monthlyNeeded).toBeNull();
  });

  it("vencida si pasó la fecha y falta dinero", () => {
    const p = computeGoalProgress({ ...base, saved: 10 }, "2027-01-05");
    expect(p.status).toBe("overdue");
    expect(p.daysLeft).toBe(-5);
    expect(p.monthlyNeeded).toBeNull();
  });

  it("aún no empieza: calcula desde la fecha de inicio", () => {
    const p = computeGoalProgress({ ...base, startDate: "2026-07-01" }, "2026-03-01");
    expect(p.status).toBe("upcoming");
    expect(p.monthlyNeeded).toBe(Math.ceil(1_200_000_00 / 7));
  });

  it("último mes: mínimo 1 mes, pide todo lo que falta", () => {
    const p = computeGoalProgress({ ...base, saved: 1_000_000_00 }, "2026-12-30");
    expect(p.monthlyNeeded).toBe(200_000_00);
  });

  it("saldo negativo se trata como cero", () => {
    expect(computeGoalProgress({ ...base, saved: -50 }, "2026-07-01").saved).toBe(0);
  });
});
