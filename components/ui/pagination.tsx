"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { cn, type Pagination as PaginationState, useT } from "@/lib";

/** Anterior / siguiente bajo la lista; la página vive en la URL. No se muestra si todo cabe en una. */
export function Pagination({
  label,
  pagination,
  previousHref,
  nextHref,
}: {
  /** Nombre accesible de la navegación. */
  label: string;
  pagination: PaginationState;
  previousHref: string;
  nextHref: string;
}) {
  const t = useT();
  const { page, pageCount, from, to, total } = pagination;
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label={label}
      className="border-border mt-4 flex flex-col items-center gap-3 border-t pt-4 text-sm sm:flex-row sm:justify-between"
    >
      <p className="text-muted tabular-nums">{t.common.pagination.range(from, to, total)}</p>
      <div className="flex items-center gap-2">
        <PageLink href={page > 1 ? previousHref : null}>
          <span aria-hidden>‹</span> {t.common.pagination.previous}
        </PageLink>
        <span className="text-muted px-1 whitespace-nowrap tabular-nums">
          {t.common.pagination.page(page, pageCount)}
        </span>
        <PageLink href={page < pageCount ? nextHref : null}>
          {t.common.pagination.next} <span aria-hidden>›</span>
        </PageLink>
      </div>
    </nav>
  );
}

/** `href` nulo: no hay más páginas en esa dirección. */
function PageLink({ href, children }: { href: string | null; children: ReactNode }) {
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
