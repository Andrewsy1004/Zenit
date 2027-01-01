import { io } from "next/cache";
import { Suspense } from "react";

import { Card, CardTitle, Pagination, Skeleton } from "@/components/ui";
import { getCategories, getCategoryGroups } from "@/features/categories/server";
import {
  DownloadPdfButton,
  parseTransactionFilters,
  TransactionFilters,
  TransactionForm,
  TransactionList,
} from "@/features/transactions";
import { getTransactionsPage } from "@/features/transactions/server";
import { pageHref, parsePage, todayIso } from "@/lib";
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
  const params = await searchParams;
  const filters = parseTransactionFilters(params);
  // Cache Components: `io()` marca que la hora actual (fecha por defecto del formulario) se lee por request.
  await io();
  const today = todayIso();
  const [categories, groups, { transactions, pagination }, t] = await Promise.all([
    getCategories(),
    getCategoryGroups(),
    getTransactionsPage(filters, parsePage(params.page)),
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
        <Pagination
          label={t.transactions.pages}
          pagination={pagination}
          previousHref={pageHref("/movimientos", params, pagination.page - 1)}
          nextHref={pageHref("/movimientos", params, pagination.page + 1)}
        />
      </Card>
    </>
  );
}
