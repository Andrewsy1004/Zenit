import Link from "next/link";

import { cn, formatMonth, shiftMonth } from "@/lib";
import { getIntlLocale, getT } from "@/lib/server";

import { MONTH_PRESETS, type DashboardPeriod } from "../schemas";

/** Filtros en una fila sobre los gráficos; viven en la URL (RF-05). */
export async function PeriodFilter({
  period,
  currentMonth,
}: {
  period: DashboardPeriod;
  currentMonth: string;
}) {
  const [t, locale] = await Promise.all([getT(), getIntlLocale()]);
  const href = (next: Partial<{ months: number; month: string; by: string }>) => {
    const params = new URLSearchParams();
    // Preset y mes se excluyen: elegir uno quita el otro.
    const month = next.months ? null : (next.month ?? period.month);
    const months = next.months ?? period.months;
    const by = next.by ?? period.by;
    if (month) params.set("month", month);
    else if (months && months !== 6) params.set("months", String(months));
    if (by !== "category") params.set("by", by);
    return params.size ? `/resumen?${params}` : "/resumen";
  };

  const shown = period.month ?? currentMonth;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Segmented
          label={t.dashboard.period}
          items={MONTH_PRESETS.map((n) => ({
            href: href({ months: n }),
            label: t.dashboard.months(n),
            active: period.months === n,
          }))}
        />
        <MonthStepper
          labels={{
            nav: t.dashboard.month,
            previous: t.dashboard.previousMonth,
            next: t.dashboard.nextMonth,
          }}
          text={formatMonth(shown, {}, locale)}
          active={period.month !== null}
          href={href({ month: shown })}
          previousHref={href({ month: shiftMonth(shown, -1) })}
          nextHref={shown < currentMonth ? href({ month: shiftMonth(shown, 1) }) : null}
        />
      </div>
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

/** Un solo mes, con flechas para moverse. Sin mes elegido muestra el actual, sin resaltar. */
function MonthStepper({
  labels,
  text,
  active,
  href,
  previousHref,
  nextHref,
}: {
  labels: { nav: string; previous: string; next: string };
  text: string;
  active: boolean;
  href: string;
  previousHref: string;
  /** `null` en el mes actual: no hay meses futuros. */
  nextHref: string | null;
}) {
  const arrow = "rounded-md px-3 py-2 text-center transition sm:py-1.5";
  return (
    <nav
      aria-label={labels.nav}
      className="border-border bg-surface flex rounded-lg border p-0.5 text-sm sm:inline-flex"
    >
      <Link
        href={previousHref}
        scroll={false}
        aria-label={labels.previous}
        className={cn(arrow, "text-muted hover:text-foreground")}
      >
        <span aria-hidden>‹</span>
      </Link>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "page" : undefined}
        className={cn(
          "min-w-24 flex-1 rounded-md px-3 py-2 text-center whitespace-nowrap tabular-nums transition first-letter:uppercase sm:flex-none sm:py-1.5",
          active ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
        )}
      >
        {text}
      </Link>
      {nextHref ? (
        <Link
          href={nextHref}
          scroll={false}
          aria-label={labels.next}
          className={cn(arrow, "text-muted hover:text-foreground")}
        >
          <span aria-hidden>›</span>
        </Link>
      ) : (
        <span
          role="link"
          aria-disabled="true"
          aria-label={labels.next}
          className={cn(arrow, "text-muted opacity-40")}
        >
          <span aria-hidden>›</span>
        </span>
      )}
    </nav>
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
