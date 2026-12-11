import Link from "next/link";

import { cn } from "@/lib";
import { getT } from "@/lib/server";

import { MONTH_PRESETS, type DashboardPeriod } from "../schemas";

/** Filtros en una fila sobre los gráficos; viven en la URL (RF-05). */
export async function PeriodFilter({ period }: { period: DashboardPeriod }) {
  const t = await getT();
  const href = (next: Partial<{ months: number; by: string }>) => {
    const params = new URLSearchParams();
    const months = next.months ?? period.months;
    const by = next.by ?? period.by;
    if (months && months !== 6) params.set("months", String(months));
    if (by !== "category") params.set("by", by);
    return params.size ? `/resumen?${params}` : "/resumen";
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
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
    <nav
      aria-label={label}
      className="border-border bg-surface flex rounded-lg border p-0.5 text-sm sm:inline-flex"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "flex-1 rounded-md px-3 py-2 text-center whitespace-nowrap transition sm:flex-none sm:py-1.5",
            item.active ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
