// Idiomas de la UI. Client-safe: lo usan el proxy, el servidor y los Client Components.

export const LOCALES = ["es", "en", "de"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LANG: Locale = "es";

/** Cookie con el idioma elegido. La lee proxy.ts para reescribir la ruta a /[lang]. */
export const LOCALE_COOKIE = "zenit-locale";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Locale de Intl para fechas y porcentajes. El dinero sigue en es-CO (ver lib/money). */
export const INTL_LOCALES: Record<Locale, string> = {
  es: "es-CO",
  en: "en-US",
  de: "de-DE",
};

/** Nombre de cada idioma en su propio idioma (para el selector). */
export const LOCALE_NAMES: Record<Locale, string> = {
  es: "Español",
  en: "English",
  de: "Deutsch",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/**
 * "/es/habitos" -> "/habitos". En el prerender usePathname() ve la ruta reescrita por el
 * proxy y en el navegador la URL real; normalizar evita diferencias de hidratación.
 */
export function stripLocalePrefix(pathname: string): string {
  const prefix = pathname.split("/")[1];
  return isLocale(prefix) ? pathname.slice(prefix.length + 1) || "/" : pathname;
}

/**
 * Mejor idioma soportado para un header Accept-Language ("de-DE,de;q=0.9,en;q=0.8").
 * Compara solo el idioma base y respeta los pesos q. Sin coincidencia -> DEFAULT_LANG.
 */
export function matchAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LANG;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { base: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.slice(2)) : 1, index };
    })
    .filter((entry) => entry.base && Number.isFinite(entry.q) && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  return ranked.map((entry) => entry.base).find(isLocale) ?? DEFAULT_LANG;
}
