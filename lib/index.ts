// API pública client-safe de lib/: se puede importar desde Server y Client Components.
// Lo que solo corre en el servidor (db, sesión) está en ./server.
export { initialActionState, validationError } from "./action-state";
export type { ActionState } from "./action-state";
export { cacheTags } from "./cache-tags";
export { cn } from "./cn";
export {
  addDays,
  daysBetween,
  daysInMonth,
  formatDate,
  formatDay,
  formatMonth,
  formatWeekday,
  fromIsoDate,
  isIsoDate,
  monthRange,
  monthsBetween,
  shiftMonth,
  toIsoDate,
  toMonthKey,
  todayIso,
} from "./dates";
export { pageHref, paginate, parsePage } from "./pagination";
export type { Pagination } from "./pagination";
export { isForeignKeyViolation, isUniqueViolation } from "./db-errors";
export {
  DEFAULT_LANG,
  getDictionary,
  INTL_LOCALES,
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_NAMES,
  LOCALES,
  matchAcceptLanguage,
  stripLocalePrefix,
} from "./i18n";
export type { Dictionary, Locale } from "./i18n";
// Hooks de idioma para Client Components.
export { changeLocale, I18nProvider, useIntlLocale, useLocale, useT } from "./i18n/client";
export {
  DEFAULT_CURRENCY,
  DEFAULT_LOCALE,
  formatMoney,
  formatMoneyCompact,
  parseMoneyInput,
  toMajorUnits,
} from "./money";
export {
  ACCENTS,
  applyTheme,
  DEFAULT_THEME,
  parseTheme,
  readStoredTheme,
  saveTheme,
  THEME_CHANGE_EVENT,
  THEME_MODES,
  THEME_STORAGE_KEY,
  themeInitScript,
  TONES,
} from "./theme";
export type { Accent, ThemeMode, ThemePrefs, Tone } from "./theme";
export { TRANSACTION_TYPES } from "./transaction-type";
export type { TransactionType } from "./transaction-type";
