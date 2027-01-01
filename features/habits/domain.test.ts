import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib";

import {
  activityByDay,
  ALL_DAYS,
  completionRate,
  currentStreak,
  formatMinutes,
  formatPeriod,
  formatSchedule,
  groupByMonth,
  isScheduled,
  longestStreak,
  minutesPerDay,
  minutesPerWeek,
  periodRange,
  shiftPeriod,
  weekStart,
} from "./domain";

const msg = getDictionary("es").habits;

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

describe("formatPeriod", () => {
  it("año, o mes con año", () => {
    expect(formatPeriod("year", "2026-01-01", "es-CO")).toBe("2026");
    expect(formatPeriod("month", "2026-12-01", "es-CO")).toBe("diciembre de 2026");
    expect(formatPeriod("month", "2026-12-01", "en-US")).toBe("December 2026");
  });
});

describe("groupByMonth", () => {
  it("agrupa por mes cruzando el año, conserva el orden y suma minutos", () => {
    const a = { date: "2027-01-01", minutes: 20 };
    const b = { date: "2026-12-31", minutes: 60 };
    const c = { date: "2026-12-29", minutes: 45 };
    expect(groupByMonth([a, b, c])).toEqual([
      { month: "2027-01", minutes: 20, items: [a] },
      { month: "2026-12", minutes: 105, items: [b, c] },
    ]);
  });

  it("vacío = sin grupos", () => {
    expect(groupByMonth([])).toEqual([]);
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

// Diciembre 2026: lunes 7, miércoles 9, viernes 11.
describe("hábitos con días programados (L, W, V)", () => {
  const MWF = [1, 3, 5];

  it("los días de descanso no cortan la racha", () => {
    expect(currentStreak(["2026-12-02", "2026-12-04", "2026-12-07", "2026-12-09"], "2026-12-10", MWF)).toBe(
      4,
    );
  });

  it("faltar un día programado corta la racha", () => {
    expect(currentStreak(["2026-12-04", "2026-12-07", "2026-12-11"], "2026-12-11", MWF)).toBe(1);
  });

  it("si hoy está programado y aún falta, la racha sigue viva", () => {
    expect(currentStreak(["2026-12-07", "2026-12-09"], "2026-12-11", MWF)).toBe(2);
  });

  it("un registro en día de descanso no suma", () => {
    expect(currentStreak(["2026-12-07", "2026-12-08", "2026-12-09"], "2026-12-09", MWF)).toBe(2);
  });

  it("mejor racha solo cuenta días programados", () => {
    const dates = ["2026-11-30", "2026-12-02", "2026-12-04", "2026-12-06", "2026-12-09", "2026-12-11"];
    expect(longestStreak(dates, MWF)).toBe(3);
    expect(longestStreak(["2026-12-08"], MWF)).toBe(0);
  });

  it("constancia sobre días programados", () => {
    expect(
      completionRate(["2026-12-07", "2026-12-08", "2026-12-09"], "2026-12-07", "2026-12-13", MWF),
    ).toBeCloseTo(2 / 3);
  });

  it("formatea el horario", () => {
    expect(formatSchedule(MWF, msg)).toBe("L · W · V");
    expect(formatSchedule([0, 6], msg)).toBe("S · D");
    expect(formatSchedule(ALL_DAYS, msg)).toBe("Todos los días");
    expect(isScheduled("2026-12-12", MWF)).toBe(false);
  });
});

describe("mapa de actividad", () => {
  it("rango de año y de mes", () => {
    expect(periodRange("year", "2026-12-11")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(periodRange("month", "2028-02-15")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });

  it("navega años y meses cruzando el cambio de año", () => {
    expect(shiftPeriod("year", "2026-12-11", -1)).toBe("2025-01-01");
    expect(shiftPeriod("month", "2026-12-11", 1)).toBe("2027-01-01");
    expect(shiftPeriod("month", "2026-01-31", -1)).toBe("2025-12-01");
  });

  it("suma minutos y cuenta hábitos por día", () => {
    const map = activityByDay([
      [
        { date: "2026-12-01", minutes: 30 },
        { date: "2026-12-02", minutes: 10 },
      ],
      [{ date: "2026-12-01", minutes: 15 }],
    ]);
    expect(map.get("2026-12-01")).toEqual({ minutes: 45, count: 2 });
    expect(map.get("2026-12-02")).toEqual({ minutes: 10, count: 1 });
    expect(map.has("2026-12-03")).toBe(false);
  });
});

describe("formatMinutes", () => {
  it("formatea minutos y horas", () => {
    expect(formatMinutes(45)).toBe("45 min");
    expect(formatMinutes(60)).toBe("1 h");
    expect(formatMinutes(95)).toBe("1 h 35 min");
  });
});
