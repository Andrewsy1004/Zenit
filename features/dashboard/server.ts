import "server-only";

// API pública solo-servidor de la feature: importar desde Server Components.
export { getDailyExpenses, getDashboardData } from "./queries";
export type { DashboardRaw } from "./queries";
