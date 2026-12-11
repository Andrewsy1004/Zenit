"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui";
import { useT } from "@/lib";

import { deleteCategory, setCategoryArchived } from "../actions";

/** Eliminar; si tiene movimientos, ofrece archivar (RF-03). */
export function CategoryRowActions({ id, archived }: { id: string; archived: boolean }) {
  const [pending, startTransition] = useTransition();
  const t = useT();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<{ status: string; message?: string }>) =>
    startTransition(async () => {
      const result = await fn();
      setError(result.status === "error" ? (result.message ?? t.common.genericError) : null);
    });

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex gap-1 sm:gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => run(() => setCategoryArchived(id, !archived))}
        >
          {archived ? t.categories.unarchive : t.categories.archive}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => deleteCategory(id))}>
          {t.common.delete}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-danger text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
