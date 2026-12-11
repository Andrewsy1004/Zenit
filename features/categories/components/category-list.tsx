import { EmptyState } from "@/components/ui";
import { getT } from "@/lib/server";

import type { CategoryDTO } from "../types";

import { CategoryRowActions } from "./category-row-actions";

/** Server Component: recibe datos ya leídos, no toca Prisma. */
export async function CategoryList({ categories }: { categories: CategoryDTO[] }) {
  const t = await getT();
  if (categories.length === 0) {
    return <EmptyState title={t.categories.empty} description={t.categories.emptyAction} />;
  }

  return (
    <ul className="divide-border divide-y">
      {categories.map((category) => (
        <li key={category.id} className="flex items-center justify-between gap-3 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: category.color }}
            />
            <div className="min-w-0">
              <p className="truncate font-medium">
                {category.name}
                {category.archived && (
                  <span className="text-muted ml-2 text-xs">({t.categories.archived})</span>
                )}
              </p>
              <p className="text-muted text-xs">
                {t.type[category.type]} · {category.groupName ?? t.categories.noGroup}
              </p>
            </div>
          </div>
          <CategoryRowActions id={category.id} archived={category.archived} />
        </li>
      ))}
    </ul>
  );
}
