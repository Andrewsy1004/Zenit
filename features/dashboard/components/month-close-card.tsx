import { Card } from "@/components/ui";
import { cn, formatMoney, formatMonth } from "@/lib";
import { getIntlLocale, getT } from "@/lib/server";

import type { MonthClose } from "../domain";

/** "¿Cómo termina el mes?": veredicto de ahorro, ritmo de gasto, proyección y comparación. */
export async function MonthCloseCard({ close }: { close: MonthClose }) {
  const [t, locale] = await Promise.all([getT(), getIntlLocale()]);
  const c = t.dashboard.close;
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const pct = (value: number) => percent.format(value);
  const monthName = formatMonth(close.month, {}, locale);
  const saved = close.savings >= 0;
  const spentShare = close.income > 0 ? close.expense / close.income : null;
  const dayShare = close.daysElapsed / close.daysInMonth;
  const verdict = close.isCurrent ? (saved ? c.onTrack : c.offTrack) : saved ? c.saved : c.overspent;
  const prevName = close.previous ? formatMonth(close.previous.month, {}, locale) : null;

  return (
    <Card className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-muted text-sm">
            {close.isCurrent ? c.currentTitle(monthName) : c.pastTitle(monthName)}
          </p>
          {/* Estado con ícono + texto: nunca solo color. */}
          <p
            className={cn("mt-1 flex items-center gap-2 font-medium", saved ? "text-income" : "text-expense")}
          >
            <span
              aria-hidden
              className="inline-flex size-5 items-center justify-center rounded-full bg-current/15 text-xs"
            >
              {saved ? "✓" : "!"}
            </span>
            {verdict}
          </p>
          <p className="mt-2 text-3xl font-semibold sm:text-4xl">
            {saved ? "+" : "−"}
            {formatMoney(Math.abs(close.savings))}
          </p>
          <p className="text-muted mt-1 text-sm">
            {close.savingsRate !== null ? c.ofIncome(pct(Math.abs(close.savingsRate))) : c.noIncome}
          </p>
        </div>

        {spentShare !== null && (
          <div>
            <div className="text-muted flex justify-between text-xs">
              <span>{c.spentShare(pct(spentShare))}</span>
              {close.isCurrent && <span>{c.dayProgress(close.daysElapsed, close.daysInMonth)}</span>}
            </div>
            {/* Barra: gasto vs ingreso. La marca vertical es el avance del mes: si la barra la supera, vas rápido. */}
            <div className="bg-border relative mt-2 h-2.5 rounded-full">
              <div
                className={cn("h-full rounded-full", spentShare > 1 ? "bg-expense" : "bg-primary")}
                style={{ width: `${Math.min(spentShare, 1) * 100}%` }}
              />
              {close.isCurrent && (
                <div
                  aria-hidden
                  className="bg-foreground absolute -top-1 h-4.5 w-0.5 rounded"
                  style={{ left: `${dayShare * 100}%` }}
                />
              )}
            </div>
          </div>
        )}
      </div>

      <dl className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {close.isCurrent && close.projectedExpense !== null && close.projectedSavings !== null && (
          <div className="bg-background rounded-lg p-4 sm:col-span-2 lg:col-span-1">
            <dt className="text-muted text-xs font-medium tracking-wide uppercase">{c.projection}</dt>
            <dd className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <p className="text-muted text-xs">{c.projectedExpense}</p>
                <p className="font-semibold tabular-nums">{formatMoney(close.projectedExpense)}</p>
              </div>
              <div>
                <p className="text-muted text-xs">{c.projectedSavings}</p>
                <p className={cn("font-semibold tabular-nums", close.projectedSavings < 0 && "text-expense")}>
                  {close.projectedSavings >= 0 ? "+" : "−"}
                  {formatMoney(Math.abs(close.projectedSavings))}
                </p>
              </div>
            </dd>
            <p className="text-muted mt-2 text-xs">{c.projectionNote}</p>
          </div>
        )}
        {close.expenseChange !== null && prevName && (
          <div className="bg-background rounded-lg p-4">
            <dt className="text-muted text-xs">
              {close.isCurrent ? c.vsPreviousToDate(prevName) : c.vsPrevious(prevName)}
            </dt>
            <dd
              className={cn(
                "mt-1 flex items-center gap-1.5 font-semibold",
                close.expenseChange > 0 ? "text-expense" : "text-income",
              )}
            >
              <span aria-hidden>{close.expenseChange > 0 ? "▲" : "▼"}</span>
              {close.expenseChange > 0
                ? c.moreSpending(pct(close.expenseChange))
                : c.lessSpending(pct(Math.abs(close.expenseChange)))}
            </dd>
          </div>
        )}
        {close.previous && prevName && (
          <div className="bg-background rounded-lg p-4">
            <dt className="text-muted text-xs">{c.pastTitle(prevName)}</dt>
            <dd
              className={cn("mt-1 font-semibold tabular-nums", close.previous.savings < 0 && "text-expense")}
            >
              {close.previous.savings >= 0 ? "+" : "−"}
              {formatMoney(Math.abs(close.previous.savings))}
            </dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
