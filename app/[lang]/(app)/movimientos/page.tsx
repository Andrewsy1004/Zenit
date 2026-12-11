import { io } from "next/cache";
import { Suspense } from "react";

import { Card, CardTitle, Skeleton } from "@/components/ui";
import { getCategories, getCategoryGroups } from "@/features/categories/server";
import {
  DownloadPdfButton,
  parseTransactionFilters,
  TransactionFilters,
  TransactionForm,
  TransactionList,
} from "@/features/transactions";
import { getTransactions } from "@/features/transactions/server";
import { toIsoDate } from "@/lib";
import { getT } from "@/lib/server";

export default async function TransactionsPage({ searchParams }: PageProps<"/[lang]/movimientos">) {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t.transactions.title}</h1>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Transactions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Transactions({ searchParams }: Pick<PageProps<"/[lang]/movimientos">, "searchParams">) {
  const filters = parseTransactionFilters(await searchParams);
  // Cache Components: `io()` marca que la hora actual (fecha por defecto del formulario) se lee por request.
  await io();
  const today = toIsoDate(new Date());
  const [categories, groups, transactions, t] = await Promise.all([
    getCategories(),
    getCategoryGroups(),
    getTransactions(filters),
    getT(),
  ]);

  return (
    <>
      <Card>
        <CardTitle className="mb-4">{t.transactions.new}</CardTitle>
        <TransactionForm categories={categories} today={today} />
      </Card>
      <Card>
        <TransactionFilters categories={categories} groups={groups} />
      </Card>
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <CardTitle>{t.transactions.list}</CardTitle>
          <DownloadPdfButton />
        </div>
        <TransactionList transactions={transactions} />
      </Card>
    </>
  );
}
