"use client";

import { useSearchParams } from "next/navigation";

import { cn, useT } from "@/lib";

/** Descarga el extracto PDF con los filtros activos de la URL y la zona horaria del navegador. */
export function DownloadPdfButton({ className }: { className?: string }) {
  const t = useT();
  const searchParams = useSearchParams();

  function href() {
    const params = new URLSearchParams(searchParams);
    params.set("tz", Intl.DateTimeFormat().resolvedOptions().timeZone);
    return `/movimientos/pdf?${params}`;
  }

  return (
    <a
      href="/movimientos/pdf"
      // La zona horaria solo existe en el navegador: se arma la URL al hacer clic.
      onClick={(event) => {
        event.currentTarget.href = href();
      }}
      download
      className={cn(
        "border-border bg-surface hover:bg-background inline-flex h-8 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition",
        "focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
      </svg>
      {t.transactions.downloadPdf}
    </a>
  );
}
