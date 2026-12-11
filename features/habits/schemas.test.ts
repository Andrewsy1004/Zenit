import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib";

import { habitSchemas } from "./schemas";

const { checkInInputSchema, habitInputSchema } = habitSchemas(getDictionary("es"));

describe("checkInInputSchema", () => {
  const base = { habitId: "h1", date: "2026-12-10" };

  it("minutos vacíos = 0 y comentario vacío = null", () => {
    const r = checkInInputSchema.parse({ ...base, minutes: "", comment: "  " });
    expect(r.minutes).toBe(0);
    expect(r.comment).toBeNull();
  });

  it("acepta minutos enteros entre 0 y 1440", () => {
    expect(checkInInputSchema.parse({ ...base, minutes: "45" }).minutes).toBe(45);
    expect(checkInInputSchema.parse({ ...base, minutes: "1440" }).minutes).toBe(1440);
  });

  it("rechaza minutos negativos, decimales o mayores a un día", () => {
    for (const minutes of ["-1", "1.5", "1441", "abc"]) {
      expect(checkInInputSchema.safeParse({ ...base, minutes }).success).toBe(false);
    }
  });

  it("rechaza fechas inválidas y comentarios largos", () => {
    expect(checkInInputSchema.safeParse({ ...base, date: "2026-02-30" }).success).toBe(false);
    expect(checkInInputSchema.safeParse({ ...base, comment: "x".repeat(501) }).success).toBe(false);
  });
});

describe("habitInputSchema", () => {
  it("objetivo opcional: vacío = null", () => {
    const r = habitInputSchema.parse({ name: "Leer", targetMinutes: "" });
    expect(r.targetMinutes).toBeNull();
    expect(r.color).toMatch(/^#/);
  });

  it("objetivo debe ser al menos 1 minuto", () => {
    expect(habitInputSchema.safeParse({ name: "Leer", targetMinutes: "0" }).success).toBe(false);
    expect(habitInputSchema.parse({ name: "Leer", targetMinutes: "30" }).targetMinutes).toBe(30);
  });

  it("días: por defecto todos; únicos y ordenados", () => {
    expect(habitInputSchema.parse({ name: "Leer" }).scheduleDays).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(habitInputSchema.parse({ name: "Leer", scheduleDays: ["5", "1", "3", "3"] }).scheduleDays).toEqual(
      [1, 3, 5],
    );
  });

  it("días: al menos uno y en 0..6", () => {
    expect(habitInputSchema.safeParse({ name: "Leer", scheduleDays: [] }).success).toBe(false);
    expect(habitInputSchema.safeParse({ name: "Leer", scheduleDays: ["7"] }).success).toBe(false);
  });

  it("nombre obligatorio", () => {
    expect(habitInputSchema.safeParse({ name: "  " }).success).toBe(false);
  });
});
