import { EmptyState } from "@/components/ui";
import { cn, formatDate, formatMoney } from "@/lib";
import { getIntlLocale, getT } from "@/lib/server";

import type { TransactionDTO } from "../types";

import { DeleteTransactionButton } from "./delete-transaction-button";

export async function TransactionList({ transactions }: { transactions: TransactionDTO[] }) {
  const [t, locale] = await Promise.all([getT(), getIntlLocale()]);
  if (transactions.length === 0) {
    return <EmptyState title={t.transactions.empty} description={t.transactions.emptyAction} />;
  }

  return (
    <>
      {/* Móvil: lista compacta en lugar de tabla. */}
      <ul className="divide-border -mx-4 divide-y sm:hidden">
        {transactions.map((tx) => (
          <li key={tx.id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: tx.category.color }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{tx.category.name}</p>
              <p className="text-muted truncate text-xs">
                {formatDate(tx.date, locale)}
                {tx.description && ` · ${tx.description}`}
              </p>
            </div>
            <Amount tx={tx} className="shrink-0" />
            <DeleteTransactionButton id={tx.id} />
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-sm">
          <thead className="text-muted text-left text-xs">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">
                {t.transactions.date}
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                {t.transactions.category}
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                {t.transactions.description}
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                {t.transactions.amount}
              </th>
              <th scope="col" className="px-4 py-2">
                <span className="sr-only">{t.transactions.actions}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {transactions.map((tx) => (
              <tr key={tx.id}>
                <td className="px-4 py-2 whitespace-nowrap">{formatDate(tx.date, locale)}</td>
                <td className="px-4 py-2">
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: tx.category.color }}
                    />
                    {tx.category.name}
                  </span>
                </td>
                <td className="text-muted px-4 py-2">{tx.description}</td>
                <td className="px-4 py-2 text-right">
                  <Amount tx={tx} />
                </td>
                <td className="px-4 py-2 text-right">
                  <DeleteTransactionButton id={tx.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Amount({ tx, className }: { tx: TransactionDTO; className?: string }) {
  return (
    <span
      className={cn(
        "font-medium whitespace-nowrap tabular-nums",
        tx.type === "INCOME" ? "text-income" : "text-expense",
        className,
      )}
    >
      {tx.type === "INCOME" ? "+" : "−"}
      {formatMoney(tx.amount)}
    </span>
  );
}
