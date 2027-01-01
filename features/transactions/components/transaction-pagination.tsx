import Link from "next/link";

import { cn } from "@/lib";
import { getT } from "@/lib/server";

import type { Pagination } from "../pagination";

/** Anterior / siguiente bajo la lista; la página vive en la URL. No se muestra si todo cabe en una. */
export async function TransactionPagination({
  pagination,
  previousHref,
  nextHref,
}: {
  pagination: Pagination;
  previousHref: string;
  nextHref: string;
}) {
  const t = await getT();
  const { page, pageCount, from, to, total } = pagination;
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label={t.transactions.pagination.label}
      className="border-border mt-4 flex flex-col items-center gap-3 border-t pt-4 text-sm sm:flex-row sm:justify-between"
    >
      <p className="text-muted tabular-nums">{t.transactions.pagination.range(from, to, total)}</p>
      <div className="flex items-center gap-2">
        <PageLink href={page > 1 ? previousHref : null}>
          <span aria-hidden>‹</span> {t.transactions.pagination.previous}
        </PageLink>
        <span className="text-muted px-1 whitespace-nowrap tabular-nums">
          {t.statement.page(page, pageCount)}
        </span>
        <PageLink href={page < pageCount ? nextHref : null}>
          {t.transactions.pagination.next} <span aria-hidden>›</span>
        </PageLink>
      </div>
    </nav>
  );
}

/** `href` nulo: no hay más páginas en esa dirección. */
function PageLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  const className =
    "border-border bg-surface inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 font-medium transition";
  if (!href) {
    return (
      <span role="link" aria-disabled="true" className={cn(className, "opacity-50")}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      scroll={false}
      className={cn(
        className,
        "hover:bg-background focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
      )}
    >
      {children}
    </Link>
  );
}
