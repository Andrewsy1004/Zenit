// Códigos de error conocidos de Prisma, sin importar el cliente generado.

function hasCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

/** Violación de restricción única. */
export const isUniqueViolation = (error: unknown) => hasCode(error, "P2002");

/** Violación de llave foránea (p. ej. borrar una categoría con movimientos). */
export const isForeignKeyViolation = (error: unknown) =>
  hasCode(error, "P2003") || hasCode(error, "P2014");
