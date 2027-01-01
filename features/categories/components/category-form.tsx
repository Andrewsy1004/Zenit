"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { Button, Field, FormMessage, Input, Select } from "@/components/ui";
import { type ActionState, initialActionState, TRANSACTION_TYPES, useT } from "@/lib";

import { createCategory, updateCategory } from "../actions";
import { DEFAULT_CATEGORY_COLOR } from "../schemas";
import type { CategoryDTO, CategoryGroupDTO } from "../types";

import { ColorPicker } from "./color-picker";

type Props = {
  groups: CategoryGroupDTO[];
  /** Si viene, el formulario edita esa categoría. */
  category?: CategoryDTO;
  onDone?: () => void;
};

export function CategoryForm({ groups, category, onDone }: Props) {
  // Cada categoría creada re-monta el selector de color con el valor por defecto.
  const [created, setCreated] = useState(0);
  const [state, action, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    if (category) return updateCategory(category.id, prev, formData);
    const result = await createCategory(prev, formData);
    if (result.status === "success") setCreated((n) => n + 1);
    return result;
  }, initialActionState);
  const t = useT();
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state.status !== "success") return;
    if (category) onDone?.();
    else formRef.current?.reset();
  }, [state, category, onDone]);

  return (
    <form ref={formRef} action={action} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" noValidate>
      <Field label={t.categories.name} errors={errors?.name}>
        {(p) => (
          <Input
            {...p}
            name="name"
            defaultValue={category?.name}
            required
            maxLength={40}
            autoComplete="off"
          />
        )}
      </Field>
      <Field label={t.categories.type} errors={errors?.type}>
        {(p) => (
          <Select {...p} name="type" defaultValue={category?.type ?? "EXPENSE"}>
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
          <Select {...p} name="groupId" defaultValue={category?.groupId ?? ""}>
            <option value="">{t.categories.noGroup}</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="sm:col-span-2 lg:col-span-3">
        <ColorPicker
          key={created}
          initial={category?.color ?? DEFAULT_CATEGORY_COLOR}
          errors={errors?.color}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-3">
        <Button type="submit" disabled={pending}>
          {pending ? t.common.saving : category ? t.common.save : t.categories.create}
        </Button>
        {category && (
          <Button variant="ghost" disabled={pending} onClick={onDone}>
            {t.common.cancel}
          </Button>
        )}
        {state.status !== "idle" && state.message && (
          <FormMessage status={state.status} message={state.message} />
        )}
      </div>
    </form>
  );
}
