"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

import { Button, Field, Input, Select } from "@/components/ui";
import type { CategoryDTO, CategoryGroupDTO } from "@/features/categories";
import { cn, TRANSACTION_TYPES, useT } from "@/lib";

const KEYS = ["from", "to", "type", "categoryId", "groupId", "min", "max", "q"] as const;

/** RF-05: los filtros se escriben en la URL; el servidor los valida y consulta. */
export function TransactionFilters({
  categories,
  groups,
}: {
  categories: CategoryDTO[];
  groups: CategoryGroupDTO[];
}) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of KEYS) {
      const value = String(data.get(key) ?? "").trim();
      if (value) params.set(key, value);
    }
    startTransition(() => router.replace(params.size ? `${pathname}?${params}` : pathname));
  }

  const get = (key: (typeof KEYS)[number]) => searchParams.get(key) ?? "";
  const activeCount = KEYS.filter((key) => get(key)).length;
  const [open, setOpen] = useState(activeCount > 0);

  return (
    // En móvil los filtros se pliegan; desde `sm:` siempre visibles.
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="transaction-filters"
        onClick={() => setOpen((v) => !v)}
        className="text-foreground flex h-10 w-full items-center justify-between text-sm font-medium sm:hidden"
      >
        <span>
          {t.transactions.filters.toggle}
          {activeCount > 0 && <span className="text-muted"> ({activeCount})</span>}
        </span>
        <span aria-hidden className={cn("text-muted transition", open && "rotate-180")}>
          ▾
        </span>
      </button>
      {/* key: re-monta con los valores de la URL al navegar atrás/adelante. */}
      <form
        id="transaction-filters"
        key={searchParams.toString()}
        onSubmit={apply}
        className={cn("gap-3 pt-2 sm:grid sm:grid-cols-2 sm:pt-0 lg:grid-cols-4", open ? "grid" : "hidden")}
        aria-busy={pending}
      >
        <Field label={t.transactions.filters.from}>
          {(p) => <Input {...p} type="date" name="from" defaultValue={get("from")} />}
        </Field>
        <Field label={t.transactions.filters.to}>
          {(p) => <Input {...p} type="date" name="to" defaultValue={get("to")} />}
        </Field>
        <Field label={t.categories.type}>
          {(p) => (
            <Select {...p} name="type" defaultValue={get("type")}>
              <option value="">{t.transactions.filters.allTypes}</option>
              {TRANSACTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t.type[type]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.transactions.category}>
          {(p) => (
            <Select {...p} name="categoryId" defaultValue={get("categoryId")}>
              <option value="">{t.transactions.filters.allCategories}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.categories.group}>
          {(p) => (
            <Select {...p} name="groupId" defaultValue={get("groupId")}>
              <option value="">{t.transactions.filters.allGroups}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.statement.minAmount}>
          {(p) => <Input {...p} name="min" inputMode="decimal" defaultValue={get("min")} />}
        </Field>
        <Field label={t.statement.maxAmount}>
          {(p) => <Input {...p} name="max" inputMode="decimal" defaultValue={get("max")} />}
        </Field>
        <Field label={t.transactions.filters.search}>
          {(p) => <Input {...p} type="search" name="q" defaultValue={get("q")} />}
        </Field>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:flex lg:col-span-4">
          <Button type="submit" variant="secondary" disabled={pending}>
            {t.transactions.filters.apply}
          </Button>
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => startTransition(() => router.replace(pathname))}
          >
            {t.transactions.filters.clear}
          </Button>
        </div>
      </form>
    </div>
  );
}
