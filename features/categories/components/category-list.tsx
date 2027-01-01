import { EmptyState } from "@/components/ui";
import { getT } from "@/lib/server";

import type { CategoryDTO, CategoryGroupDTO } from "../types";

import { CategoryRow } from "./category-row";

/** Server Component: recibe datos ya leídos, no toca Prisma. */
export async function CategoryList({
  categories,
  groups,
  filtered,
}: {
  categories: CategoryDTO[];
  groups: CategoryGroupDTO[];
  /** Hay un filtro activo: una lista vacía no significa que no existan categorías. */
  filtered: boolean;
}) {
  const t = await getT();
  if (categories.length === 0) {
    return filtered ? (
      <EmptyState title={t.categories.emptyFiltered} />
    ) : (
      <EmptyState title={t.categories.empty} description={t.categories.emptyAction} />
    );
  }

  return (
    <ul className="divide-border divide-y">
      {categories.map((category) => (
        <li key={category.id} className="py-3 first:pt-0 last:pb-0">
          <CategoryRow category={category} groups={groups} />
        </li>
      ))}
    </ul>
  );
}
