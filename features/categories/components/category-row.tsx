"use client";

import { useState } from "react";

import { cn, useT } from "@/lib";

import { deleteCategory, setCategoryArchived } from "../actions";
import type { CategoryDTO, CategoryGroupDTO } from "../types";

import { CategoryForm } from "./category-form";
import { RowActions } from "./row-actions";

/** Fila de categoría: color, nombre, tipo y grupo, con edición en el mismo lugar (RF-03). */
export function CategoryRow({ category, groups }: { category: CategoryDTO; groups: CategoryGroupDTO[] }) {
  const t = useT();
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div className="bg-background rounded-lg p-4">
        <CategoryForm groups={groups} category={category} onDone={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <div className={cn("flex min-w-0 items-center gap-3", category.archived && "opacity-60")}>
        {/* Inicial sobre un fondo tenue del color: se distingue aunque dos colores se parezcan. */}
        <span
          aria-hidden
          className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg text-sm font-semibold uppercase"
        >
          <span className="absolute inset-0 opacity-25" style={{ backgroundColor: category.color }} />
          <span className="absolute inset-x-0 bottom-0 h-1" style={{ backgroundColor: category.color }} />
          <span className="relative">{[...category.name][0]}</span>
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="truncate">{category.name}</span>
            {category.archived && (
              <span className="border-border text-muted shrink-0 rounded-full border px-2 py-0.5 text-xs font-normal">
                {t.categories.archived}
              </span>
            )}
          </p>
          <p className="text-muted truncate text-xs">
            <span className={category.type === "INCOME" ? "text-income" : undefined}>
              {t.type[category.type]}
            </span>
            {" · "}
            {category.groupName ?? t.categories.noGroup}
          </p>
        </div>
      </div>
      <RowActions
        name={category.name}
        onEdit={() => setEditing(true)}
        onDelete={() => deleteCategory(category.id)}
        archive={{
          archived: category.archived,
          onToggle: () => setCategoryArchived(category.id, !category.archived),
        }}
      />
    </div>
  );
}
