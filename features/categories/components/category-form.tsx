"use client";

import { useActionState, useEffect, useRef } from "react";

import { Button, Field, FormMessage, Input, Select } from "@/components/ui";
import { initialActionState, TRANSACTION_TYPES, useT } from "@/lib";

import { createCategory } from "../actions";
import type { CategoryGroupDTO } from "../types";

export function CategoryForm({ groups }: { groups: CategoryGroupDTO[] }) {
  const [state, action, pending] = useActionState(createCategory, initialActionState);
  const t = useT();
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label={t.categories.name} errors={errors?.name}>
        {(p) => <Input {...p} name="name" required maxLength={40} autoComplete="off" />}
      </Field>
      <Field label={t.categories.type} errors={errors?.type}>
        {(p) => (
          <Select {...p} name="type" defaultValue="EXPENSE">
            {TRANSACTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {t.type[type]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.categories.group} errors={errors?.groupId}>
        {(p) => (
          <Select {...p} name="groupId" defaultValue="">
            <option value="">{t.categories.noGroup}</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.categories.color} errors={errors?.color}>
        {(p) => <Input {...p} name="color" type="color" defaultValue="#64748b" className="p-1" />}
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? t.common.saving : t.categories.new}
        </Button>
        {state.status !== "idle" && state.message && (
          <FormMessage status={state.status} message={state.message} />
        )}
      </div>
    </form>
  );
}
