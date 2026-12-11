import { Suspense } from "react";

import { Card, CardTitle, Skeleton } from "@/components/ui";
import { CategoryForm, CategoryList, GroupForm, GroupRow } from "@/features/categories";
import { getCategories, getCategoryGroups } from "@/features/categories/server";
import { getT } from "@/lib/server";

export default async function CategoriesPage() {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t.categories.title}</h1>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Categories />
      </Suspense>
    </div>
  );
}

async function Categories() {
  const [categories, groups, t] = await Promise.all([
    getCategories({ includeArchived: true }),
    getCategoryGroups(),
    getT(),
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="flex flex-col gap-6">
        <Card>
          <CardTitle className="mb-4">{t.categories.new}</CardTitle>
          <CategoryForm groups={groups} />
        </Card>
        <Card>
          <CategoryList categories={categories} />
        </Card>
      </div>
      <Card>
        <CardTitle className="mb-4">{t.categories.groups.title}</CardTitle>
        <GroupForm />
        <ul className="divide-border mt-4 divide-y text-sm">
          {groups.length === 0 && <li className="text-muted py-2">{t.categories.groups.empty}</li>}
          {groups.map((group) => (
            <li key={group.id} className="py-2">
              <GroupRow group={group} />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
