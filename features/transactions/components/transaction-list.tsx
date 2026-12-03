import { EmptyState } from "@/components/ui";
import { cn, formatDate, formatMoney, t } from "@/lib";

import type { TransactionDTO } from "../types";

import { DeleteTransactionButton } from "./delete-transaction-button";

export function TransactionList({ transactions }: { transactions: TransactionDTO[] }) {
  if (transactions.length === 0) {
    return <EmptyState title={t.transactions.empty} description={t.transactions.emptyAction} />;
  }

  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[560px] text-sm">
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
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-border divide-y">
          {transactions.map((tx) => (
            <tr key={tx.id}>
              <td className="px-4 py-2 whitespace-nowrap">{formatDate(tx.date)}</td>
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
              <td
                className={cn(
                  "px-4 py-2 text-right font-medium whitespace-nowrap tabular-nums",
                  tx.type === "INCOME" ? "text-income" : "text-expense",
                )}
              >
                {tx.type === "INCOME" ? "+" : "−"}
                {formatMoney(tx.amount)}
              </td>
              <td className="px-4 py-2 text-right">
                <DeleteTransactionButton id={tx.id} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
