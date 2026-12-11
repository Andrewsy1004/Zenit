// API client-safe de i18n. Leer el idioma actual: `getT()` en el servidor (./server),
// `useT()` / `useLocale()` en Client Components (./client).
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import type { Locale } from "./locales";
import type { Dictionary } from "./types";

const dictionaries: Record<Locale, Dictionary> = { es, en, de };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export {
  DEFAULT_LANG,
  INTL_LOCALES,
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_NAMES,
  LOCALES,
  matchAcceptLanguage,
  stripLocalePrefix,
} from "./locales";
export type { Locale } from "./locales";
export type { Dictionary } from "./types";
