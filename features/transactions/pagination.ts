// Pura y testeable: sin server-only ni acceso a la base de datos.

/** Movimientos por página en la lista. */
export const PAGE_SIZE = 10;

export type Pagination = {
  /** Página actual (desde 1), siempre dentro de `pageCount`. */
  page: number;
  pageCount: number;
  total: number;
  /** Posición (desde 1) del primer y último movimiento de la página; 0 si no hay ninguno. */
  from: number;
  to: number;
};

/** `?page=` de la URL. Un valor inválido vuelve a la primera página. */
export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && /^[1-9]\d{0,8}$/.test(raw) ? Number(raw) : 1;
}

/** Acota la página pedida a las que existen (p. ej. tras borrar el último movimiento de la última). */
export function paginate(total: number, requested: number, size = PAGE_SIZE): Pagination {
  const pageCount = Math.max(Math.ceil(total / size), 1);
  const page = Math.min(Math.max(requested, 1), pageCount);
  return {
    page,
    pageCount,
    total,
    from: total === 0 ? 0 : (page - 1) * size + 1,
    to: Math.min(page * size, total),
  };
}

/** Enlace a una página conservando los filtros de la URL. La primera va sin `page`. */
export function pageHref(
  pathname: string,
  searchParams: Record<string, string | string[] | undefined>,
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first && key !== "page") params.set(key, first);
  }
  if (page > 1) params.set("page", String(page));
  return params.size ? `${pathname}?${params}` : pathname;
}
