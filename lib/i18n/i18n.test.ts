import { describe, expect, it } from "vitest";

import { getDictionary } from "./index";
import { LOCALES, matchAcceptLanguage, stripLocalePrefix } from "./locales";

/** Forma de un diccionario: claves, largo de arrays y aridad de funciones. */
function shape(value: unknown): unknown {
  if (typeof value === "function") return `fn/${value.length}`;
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

describe("diccionarios", () => {
  it.each(LOCALES.filter((l) => l !== "es"))("%s tiene la misma forma que es", (locale) => {
    expect(shape(getDictionary(locale))).toEqual(shape(getDictionary("es")));
  });
});

describe("matchAcceptLanguage", () => {
  it("elige el idioma soportado con más peso", () => {
    expect(matchAcceptLanguage("de-DE,de;q=0.9,en;q=0.8")).toBe("de");
    expect(matchAcceptLanguage("fr-FR,fr;q=0.9,en-US;q=0.8,es;q=0.7")).toBe("en");
    expect(matchAcceptLanguage("en;q=0.5,es;q=0.9")).toBe("es");
  });

  it("sin coincidencia o vacío -> español", () => {
    expect(matchAcceptLanguage("fr,it")).toBe("es");
    expect(matchAcceptLanguage(null)).toBe("es");
    expect(matchAcceptLanguage("de;q=0")).toBe("es");
  });
});

describe("stripLocalePrefix", () => {
  it("quita solo un prefijo de idioma soportado", () => {
    expect(stripLocalePrefix("/es/habitos")).toBe("/habitos");
    expect(stripLocalePrefix("/en")).toBe("/");
    expect(stripLocalePrefix("/habitos")).toBe("/habitos");
    expect(stripLocalePrefix("/esx/a")).toBe("/esx/a");
  });
});
