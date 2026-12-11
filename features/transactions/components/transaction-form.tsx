"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { Button, Field, FormMessage, Input, Select } from "@/components/ui";
import type { CategoryDTO } from "@/features/categories";
import { initialActionState, TRANSACTION_TYPES, type TransactionType, useT } from "@/lib";

import { createTransaction } from "../actions";

type Props = {
  categories: CategoryDTO[];
  /** YYYY-MM-DD calculado en el servidor, para no depender del reloj del cliente al hidratar. */
  today: string;
};

export function TransactionForm({ categories, today }: Props) {
  const t = useT();
  const [state, action, pending] = useActionState(createTransaction, initialActionState);
  const [type, setType] = useState<TransactionType>("EXPENSE");
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const options = categories.filter((category) => category.type === type);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" noValidate>
      <Field label={t.categories.type} errors={errors?.type}>
        {(p) => (
          <Select
            {...p}
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as TransactionType)}
          >
            {TRANSACTION_TYPES.map((value) => (
              <option key={value} value={value}>
                {t.type[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.transactions.amount} errors={errors?.amount} hint={t.transactions.amountHint}>
        {(p) => <Input {...p} name="amount" inputMode="decimal" required autoComplete="off" />}
      </Field>
      <Field label={t.transactions.date} errors={errors?.date}>
        {(p) => <Input {...p} name="date" type="date" required defaultValue={today} />}
      </Field>
      <Field label={t.transactions.category} errors={errors?.categoryId}>
        {(p) => (
          <Select key={type} {...p} name="categoryId" required defaultValue="">
            <option value="" disabled>
              —
            </option>
            {options.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={`${t.transactions.description} (${t.common.optional})`} errors={errors?.description}>
        {(p) => <Input {...p} name="description" maxLength={140} autoComplete="off" />}
      </Field>
      <div className="flex items-end gap-3">
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? t.common.saving : t.transactions.new}
        </Button>
      </div>
      {state.status !== "idle" && state.message && (
        <div className="sm:col-span-2 lg:col-span-3">
          <FormMessage status={state.status} message={state.message} />
        </div>
      )}
    </form>
  );
}
