import Link from "next/link";

import { cn, t } from "@/lib";

import { MONTH_PRESETS, type DashboardPeriod } from "../schemas";

/** Filtros en una fila sobre los gráficos; viven en la URL (RF-05). */
export function PeriodFilter({ period }: { period: DashboardPeriod }) {
  const href = (next: Partial<{ months: number; by: string }>) => {
    const params = new URLSearchParams();
    const months = next.months ?? period.months;
    const by = next.by ?? period.by;
    if (months && months !== 6) params.set("months", String(months));
    if (by !== "category") params.set("by", by);
    return params.size ? `/resumen?${params}` : "/resumen";
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Segmented
        label={t.dashboard.period}
        items={MONTH_PRESETS.map((n) => ({
          href: href({ months: n }),
          label: t.dashboard.months(n),
          active: period.months === n,
        }))}
      />
      <Segmented
        label={t.dashboard.charts.expenseBreakdown}
        items={[
          { href: href({ by: "category" }), label: t.dashboard.byCategory, active: period.by === "category" },
          { href: href({ by: "group" }), label: t.dashboard.byGroup, active: period.by === "group" },
        ]}
      />
    </div>
  );
}

function Segmented({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="border-border bg-surface inline-flex rounded-lg border p-0.5 text-sm">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-1.5 transition",
            item.active ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
