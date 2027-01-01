import { Suspense } from "react";

import { Card, CardTitle, Pagination, SegmentedNav, Skeleton } from "@/components/ui";
import {
  CATEGORY_PAGE_SIZE,
  CategoryForm,
  CategoryList,
  countByGroup,
  GroupForm,
  GroupRow,
  listCategories,
  parseCategoryType,
} from "@/features/categories";
import { getCategories, getCategoryGroups } from "@/features/categories/server";
import { pageHref, paginate, parsePage, TRANSACTION_TYPES } from "@/lib";
import { getT } from "@/lib/server";

const PATH = "/categorias";

export default async function CategoriesPage({ searchParams }: PageProps<"/[lang]/categorias">) {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t.categories.title}</h1>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Categories searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Categories({ searchParams }: Pick<PageProps<"/[lang]/categorias">, "searchParams">) {
  const params = await searchParams;
  const [categories, groups, t] = await Promise.all([
    getCategories({ includeArchived: true }),
    getCategoryGroups(),
    getT(),
  ]);

  const type = parseCategoryType(params.type);
  const visible = listCategories(categories, type);
  const pagination = paginate(visible.length, parsePage(params.page), CATEGORY_PAGE_SIZE);
  const pageItems = visible.slice((pagination.page - 1) * CATEGORY_PAGE_SIZE, pagination.to);
  const groupCounts = countByGroup(categories);

  return (
    <>
      <details className="group" open={categories.length === 0 || undefined}>
        <summary className="bg-primary text-primary-foreground focus-visible:outline-ring inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-4 text-sm font-medium transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="transition group-open:rotate-45">
            +
          </span>
          {t.categories.new}
        </summary>
        <Card className="mt-4">
          <CategoryForm groups={groups} />
        </Card>
      </details>

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>
              {t.categories.list} <Count value={visible.length} />
            </CardTitle>
            <SegmentedNav
              label={t.categories.type}
              items={[
                { href: PATH, label: t.categories.allTypes, active: type === null },
                ...TRANSACTION_TYPES.map((value) => ({
                  href: pageHref(PATH, { type: value }, 1),
                  label: t.type[value],
                  active: type === value,
                })),
              ]}
            />
          </div>
          <CategoryList categories={pageItems} groups={groups} filtered={type !== null} />
          <Pagination
            label={t.categories.pages}
            pagination={pagination}
            previousHref={pageHref(PATH, params, pagination.page - 1)}
            nextHref={pageHref(PATH, params, pagination.page + 1)}
          />
        </Card>

        <Card>
          <CardTitle className="mb-4">
            {t.categories.groups.title} <Count value={groups.length} />
          </CardTitle>
          <GroupForm />
          <ul className="divide-border mt-4 divide-y text-sm">
            {groups.length === 0 && <li className="text-muted py-2">{t.categories.groups.empty}</li>}
            {groups.map((group) => (
              <li key={group.id} className="py-2">
                <GroupRow group={group} count={groupCounts.get(group.id) ?? 0} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

function Count({ value }: { value: number }) {
  return <span className="text-muted ml-1 text-sm font-normal tabular-nums">{value}</span>;
}
