import { describe, expect, it } from "vitest";

import {
  completionRate,
  currentStreak,
  formatMinutes,
  longestStreak,
  minutesPerDay,
  minutesPerWeek,
  weekStart,
} from "./domain";

describe("currentStreak", () => {
  it("cuenta días seguidos hasta hoy", () => {
    expect(currentStreak(["2026-12-08", "2026-12-09", "2026-12-10"], "2026-12-10")).toBe(3);
  });

  it("si hoy falta, la racha sigue viva desde ayer", () => {
    expect(currentStreak(["2026-12-08", "2026-12-09"], "2026-12-10")).toBe(2);
  });

  it("un hueco corta la racha", () => {
    expect(currentStreak(["2026-12-06", "2026-12-08", "2026-12-10"], "2026-12-10")).toBe(1);
    expect(currentStreak(["2026-12-07"], "2026-12-10")).toBe(0);
  });

  it("cruza cambios de mes", () => {
    expect(currentStreak(["2026-11-30", "2026-12-01"], "2026-12-01")).toBe(2);
  });
});

describe("longestStreak", () => {
  it("encuentra la racha más larga sin importar el orden", () => {
    expect(longestStreak(["2026-12-10", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-09"])).toBe(3);
  });

  it("vacío = 0", () => {
    expect(longestStreak([])).toBe(0);
  });
});

describe("minutesPerDay", () => {
  it("rellena con 0 los días sin registro", () => {
    const checkIns = [
      { date: "2026-12-01", minutes: 30 },
      { date: "2026-12-03", minutes: 45 },
      { date: "2026-11-20", minutes: 99 },
    ];
    expect(minutesPerDay(checkIns, "2026-12-01", "2026-12-04")).toEqual([30, 0, 45, 0]);
  });
});

describe("weekStart / minutesPerWeek", () => {
  it("la semana empieza el lunes", () => {
    expect(weekStart("2026-12-10")).toBe("2026-12-07"); // jueves
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // domingo
    expect(weekStart("2026-12-07")).toBe("2026-12-07"); // lunes
  });

  it("agrupa por semana y descarta lo que queda fuera", () => {
    const checkIns = [
      { date: "2026-12-07", minutes: 10 },
      { date: "2026-12-10", minutes: 20 },
      { date: "2026-12-01", minutes: 5 },
      { date: "2026-10-01", minutes: 999 },
    ];
    expect(minutesPerWeek(checkIns, "2026-12-10", 2)).toEqual({
      weeks: ["2026-11-30", "2026-12-07"],
      values: [5, 30],
    });
  });
});

describe("completionRate", () => {
  it("fracción de días con registro", () => {
    expect(completionRate(["2026-12-01", "2026-12-03"], "2026-12-01", "2026-12-04")).toBe(0.5);
    expect(completionRate([], "2026-12-01", "2026-12-04")).toBe(0);
  });
});

describe("formatMinutes", () => {
  it("formatea minutos y horas", () => {
    expect(formatMinutes(45)).toBe("45 min");
    expect(formatMinutes(60)).toBe("1 h");
    expect(formatMinutes(95)).toBe("1 h 35 min");
  });
});
