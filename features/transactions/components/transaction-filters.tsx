"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition, type FormEvent } from "react";

import { Button, Field, Input, Select } from "@/components/ui";
import type { CategoryDTO, CategoryGroupDTO } from "@/features/categories";
import { t, TRANSACTION_TYPES } from "@/lib";

const KEYS = ["from", "to", "type", "categoryId", "groupId", "min", "max", "q"] as const;

/** RF-05: los filtros se escriben en la URL; el servidor los valida y consulta. */
export function TransactionFilters({
  categories,
  groups,
}: {
  categories: CategoryDTO[];
  groups: CategoryGroupDTO[];
}) {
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

  return (
    // key: re-monta con los valores de la URL al navegar atrás/adelante.
    <form
      key={searchParams.toString()}
      onSubmit={apply}
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      aria-busy={pending}
    >
      <Field label="Desde">
        {(p) => <Input {...p} type="date" name="from" defaultValue={get("from")} />}
      </Field>
      <Field label="Hasta">{(p) => <Input {...p} type="date" name="to" defaultValue={get("to")} />}</Field>
      <Field label={t.categories.type}>
        {(p) => (
          <Select {...p} name="type" defaultValue={get("type")}>
            <option value="">Todos</option>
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
            <option value="">Todas</option>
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
            <option value="">Todos</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Monto mínimo">
        {(p) => <Input {...p} name="min" inputMode="decimal" defaultValue={get("min")} />}
      </Field>
      <Field label="Monto máximo">
        {(p) => <Input {...p} name="max" inputMode="decimal" defaultValue={get("max")} />}
      </Field>
      <Field label="Buscar">{(p) => <Input {...p} type="search" name="q" defaultValue={get("q")} />}</Field>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
        <Button type="submit" variant="secondary" disabled={pending}>
          Filtrar
        </Button>
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() => startTransition(() => router.replace(pathname))}
        >
          Limpiar
        </Button>
      </div>
    </form>
  );
}
