import { EmptyState } from "@/components/ui";
import { t } from "@/lib";

import type { CategoryDTO } from "../types";

import { CategoryRowActions } from "./category-row-actions";

/** Server Component: recibe datos ya leídos, no toca Prisma. */
export function CategoryList({ categories }: { categories: CategoryDTO[] }) {
  if (categories.length === 0) {
    return <EmptyState title={t.categories.empty} description={t.categories.emptyAction} />;
  }

  return (
    <ul className="divide-y divide-border">
      {categories.map((category) => (
        <li key={category.id} className="flex items-center justify-between gap-3 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
            <div className="min-w-0">
              <p className="truncate font-medium">
                {category.name}
                {category.archived && <span className="ml-2 text-xs text-muted">({t.categories.archived})</span>}
              </p>
              <p className="text-xs text-muted">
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
