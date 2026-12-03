import "server-only";

// API pública solo-servidor de lib/.
export { getCurrentUser, requireUser, requireUserId } from "./auth";
export type { CurrentUser } from "./auth";

// MODO DEMO: datos en memoria mientras no hay base de datos.
export { DEMO_USER, mockDb, newId, prismaLikeError } from "./mock";
export type { MockCategory, MockGroup, MockTransaction } from "./mock";

// BASE DE DATOS: descomentar al conectar Neon (busca "BASE DE DATOS:" y "AUTH:" en el proyecto).
// Comentado porque `lib/db` crea el cliente de Prisma al importarse y exige DATABASE_URL.
// export { db } from "./db";
