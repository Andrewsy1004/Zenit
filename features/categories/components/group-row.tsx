"use client";

import { useActionState, useState, useTransition } from "react";

import { Button, Field, Input } from "@/components/ui";
import { initialActionState, useT } from "@/lib";

import { deleteGroup, updateGroup } from "../actions";
import type { CategoryGroupDTO } from "../types";

/** Fila de grupo: nombre con acciones de editar y eliminar. */
export function GroupRow({ group }: { group: CategoryGroupDTO }) {
  const [editing, setEditing] = useState(false);

  return editing ? (
    <GroupEditForm group={group} onDone={() => setEditing(false)} />
  ) : (
    <GroupView group={group} onEdit={() => setEditing(true)} />
  );
}

function GroupView({ group, onEdit }: { group: CategoryGroupDTO; onEdit: () => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const t = useT();

  const remove = () =>
    startTransition(async () => {
      const result = await deleteGroup(group.id);
      setError(result.status === "error" ? (result.message ?? t.common.genericError) : null);
    });

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate">{group.name}</span>
        <div className="flex shrink-0 gap-1">
          <Button size="sm" variant="ghost" disabled={pending} onClick={onEdit}>
            {t.common.edit}
          </Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={remove}>
            {t.common.delete}
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-danger text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

function GroupEditForm({ group, onDone }: { group: CategoryGroupDTO; onDone: () => void }) {
  const [state, action, pending] = useActionState(
    async (prev: typeof initialActionState, formData: FormData) => {
      const result = await updateGroup(group.id, prev, formData);
      if (result.status === "success") onDone();
      return result;
    },
    initialActionState,
  );
  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const t = useT();

  return (
    <form action={action} className="flex flex-col gap-2" noValidate>
      <Field label={t.categories.groups.name} errors={errors?.name}>
        {(p) => (
          <Input {...p} name="name" defaultValue={group.name} required maxLength={40} autoComplete="off" />
        )}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? t.common.saving : t.common.save}
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={onDone}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
