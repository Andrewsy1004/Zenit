"use client";

import type { ReactNode } from "react";

import { Card, CardTitle } from "@/components/ui";
import { useT } from "@/lib";

type Props = {
  title: string;
  hint?: string;
  /** Leyenda HTML (identidad nunca solo por color). */
  legend?: ReactNode;
  /** Vista de tabla accesible con los mismos datos. */
  table: { headers: string[]; rows: (string | number)[][] };
  children: ReactNode;
  className?: string;
};

export function ChartCard({ title, hint, legend, table, children, className }: Props) {
  const t = useT();
  return (
    <Card className={className}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <CardTitle>{title}</CardTitle>
          {hint && <p className="text-muted mt-0.5 text-xs">{hint}</p>}
        </div>
        {legend}
      </div>
      <div className="mt-4">{children}</div>
      <details className="mt-3 text-sm">
        <summary className="text-muted hover:text-foreground cursor-pointer text-xs">
          {t.dashboard.showTable}
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted">
              <tr>
                {table.headers.map((h, i) => (
                  <th
                    key={h}
                    scope="col"
                    className={i === 0 ? "py-1 pr-3 font-medium" : "py-1 pl-3 text-right font-medium"}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {table.rows.map((row) => (
                <tr key={String(row[0])}>
                  {row.map((cell, i) => (
                    <td key={i} className={i === 0 ? "py-1 pr-3" : "py-1 pl-3 text-right tabular-nums"}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  );
}

export function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="text-muted inline-flex items-center gap-1.5 text-xs">
      <span aria-hidden className="size-2.5 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}
