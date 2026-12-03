// API pública client-safe de lib/: se puede importar desde Server y Client Components.
// Lo que solo corre en el servidor (db, sesión, datos demo) está en ./server.
export { initialActionState, validationError } from "./action-state";
export type { ActionState } from "./action-state";
export { cacheTags } from "./cache-tags";
export { cn } from "./cn";
export {
  daysInMonth,
  formatDate,
  formatMonth,
  fromIsoDate,
  isIsoDate,
  monthRange,
  monthsBetween,
  toIsoDate,
  toMonthKey,
} from "./dates";
export { isForeignKeyViolation, isUniqueViolation } from "./db-errors";
export { t } from "./i18n";
export type { Dictionary } from "./i18n";
export {
  DEFAULT_CURRENCY,
  DEFAULT_LOCALE,
  formatMoney,
  formatMoneyCompact,
  parseMoneyInput,
  toMajorUnits,
} from "./money";
export { TRANSACTION_TYPES } from "./transaction-type";
export type { TransactionType } from "./transaction-type";
