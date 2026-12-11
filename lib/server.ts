import "server-only";

// API pública solo-servidor de lib/.
export { getCurrentUser, requireUser, requireUserId } from "./auth";
export type { CurrentUser } from "./auth";
export { getIntlLocale, getLocale, getRequestLocale, getRequestT, getT } from "./i18n/server";

// `lib/db` crea el cliente de Prisma al importarse y exige DATABASE_URL.
export { db } from "./db";
