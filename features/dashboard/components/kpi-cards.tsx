import { Card } from "@/components/ui";
import { cn, formatMoney, t } from "@/lib";

import type { Totals } from "../domain";

export function KpiCards({ totals }: { totals: Totals }) {
  const items = [
    { label: t.dashboard.income, value: totals.income, className: "text-income" },
    { label: t.dashboard.expense, value: totals.expense, className: "text-expense" },
    {
      label: t.dashboard.balance,
      value: totals.balance,
      className: totals.balance < 0 ? "text-expense" : "",
    },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <Card key={item.label}>
          <p className="text-muted text-sm">{item.label}</p>
          <p className={cn("mt-1 text-2xl font-semibold tabular-nums", item.className)}>
            {formatMoney(item.value)}
          </p>
        </Card>
      ))}
    </div>
  );
}
