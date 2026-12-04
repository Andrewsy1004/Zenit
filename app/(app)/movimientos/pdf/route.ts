import type { NextRequest } from "next/server";

import { getCategories, getCategoryGroups } from "@/features/categories/server";
import { parseTransactionFilters } from "@/features/transactions";
import {
  EXPORT_LIMIT,
  getTransactionsForExport,
  renderStatementPdf,
  type StatementData,
} from "@/features/transactions/server";
import { formatDate, formatMoney, t, toIsoDate } from "@/lib";
import { getCurrentUser } from "@/lib/server";

const s = t.statement;
const FALLBACK_TIME_ZONE = "America/Bogota";

/** Zona horaria enviada por el navegador; si no es válida se usa la de Colombia. */
function resolveTimeZone(value: string | null): string {
  if (!value) return FALLBACK_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("es-CO", { timeZone: value });
    return value;
  } catch {
    return FALLBACK_TIME_ZONE;
  }
}

/**
 * Extracto PDF de movimientos. Usa los mismos filtros de la URL que /movimientos,
 * así el PDF refleja exactamente lo que el usuario está viendo.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new Response("No autorizado", { status: 401 });

  const params = request.nextUrl.searchParams;
  const filters = parseTransactionFilters(Object.fromEntries(params));
  const timeZone = resolveTimeZone(params.get("tz"));

  const [rows, categories, groups] = await Promise.all([
    getTransactionsForExport(user.id, filters),
    getCategories({ includeArchived: true }),
    getCategoryGroups(),
  ]);

  const period =
    filters.from && filters.to
      ? `${formatDate(filters.from)} – ${formatDate(filters.to)}`
      : filters.from
        ? s.since(formatDate(filters.from))
        : filters.to
          ? s.until(formatDate(filters.to))
          : s.allTime;

  const appliedFilters: StatementData["filters"] = [];
  if (filters.type) appliedFilters.push({ label: t.categories.type, value: t.type[filters.type] });
  if (filters.categoryId) {
    const name = categories.find((c) => c.id === filters.categoryId)?.name;
    if (name) appliedFilters.push({ label: t.transactions.category, value: name });
  }
  if (filters.groupId) {
    const name = groups.find((g) => g.id === filters.groupId)?.name;
    if (name) appliedFilters.push({ label: t.categories.group, value: name });
  }
  if (filters.min !== undefined) appliedFilters.push({ label: s.minAmount, value: formatMoney(filters.min) });
  if (filters.max !== undefined) appliedFilters.push({ label: s.maxAmount, value: formatMoney(filters.max) });
  if (filters.q) appliedFilters.push({ label: s.search, value: `"${filters.q}"` });

  const now = new Date();
  const generatedAt = new Intl.DateTimeFormat("es-CO", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone,
  }).format(now);

  const pdf = await renderStatementPdf({
    holderName: user.name ?? user.email ?? "—",
    holderEmail: user.name ? user.email : null,
    generatedAt,
    period,
    filters: appliedFilters,
    transactions: rows,
    truncated: rows.length >= EXPORT_LIMIT,
    limit: EXPORT_LIMIT,
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${s.fileName(toIsoDate(now))}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
