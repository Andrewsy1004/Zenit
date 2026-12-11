"use client";

import { createContext, use, type ReactNode } from "react";

import { getDictionary } from "./index";
import { DEFAULT_LANG, INTL_LOCALES, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "./locales";

const LocaleContext = createContext<Locale>(DEFAULT_LANG);

/** Lo monta el root layout con el idioma de la ruta (/[lang]). */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale(): Locale {
  return use(LocaleContext);
}

/** Diccionario del idioma actual. */
export function useT() {
  return getDictionary(useLocale());
}

/** Locale de Intl (es-CO, en-US, de-DE) para formatear fechas y porcentajes. */
export function useIntlLocale(): string {
  return INTL_LOCALES[useLocale()];
}

/**
 * Guarda el idioma y recarga: el proxy reescribe la ruta al nuevo /[lang] y cambia el
 * root layout, así que una recarga completa es lo más simple y deja todo consistente.
 */
export function changeLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
  window.location.reload();
}
