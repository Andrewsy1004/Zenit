// Idioma en el servidor. Dos fuentes según dónde se corra:
// - Server Components: el root param /[lang] (proxy.ts reescribe cada ruta a /[lang]/...).
// - Server Actions y Route Handlers no pueden leer root params: usan la cookie (o Accept-Language).
import { cookies, headers } from "next/headers";
import { lang } from "next/root-params";

import { getDictionary } from "./index";
import {
  DEFAULT_LANG,
  INTL_LOCALES,
  isLocale,
  LOCALE_COOKIE,
  matchAcceptLanguage,
  type Locale,
} from "./locales";

/** Idioma de la ruta actual (Server Components). */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LANG;
}

/** Diccionario del idioma de la ruta actual (Server Components). */
export async function getT() {
  return getDictionary(await getLocale());
}

/** Locale de Intl de la ruta actual (Server Components). */
export async function getIntlLocale() {
  return INTL_LOCALES[await getLocale()];
}

/** Idioma de la petición (Server Actions y Route Handlers). */
export async function getRequestLocale(): Promise<Locale> {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  return matchAcceptLanguage((await headers()).get("accept-language"));
}

/** Diccionario del idioma de la petición (Server Actions y Route Handlers). */
export async function getRequestT() {
  return getDictionary(await getRequestLocale());
}
