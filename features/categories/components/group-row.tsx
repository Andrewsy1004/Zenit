"use client";

import { useActionState, useState } from "react";

import { Button, Field, Input } from "@/components/ui";
import { initialActionState, useT } from "@/lib";

import { deleteGroup, updateGroup } from "../actions";
import type { CategoryGroupDTO } from "../types";

import { RowActions } from "./row-actions";

type GroupRowProps = {
  group: CategoryGroupDTO;
  /** Categorías que tiene el grupo. */
  count: number;
};

/** Fila de grupo: nombre con acciones de editar y eliminar. */
export function GroupRow({ group, count }: GroupRowProps) {
  const [editing, setEditing] = useState(false);

  return editing ? (
    <GroupEditForm group={group} onDone={() => setEditing(false)} />
  ) : (
    <GroupView group={group} count={count} onEdit={() => setEditing(true)} />
  );
}

function GroupView({ group, count, onEdit }: GroupRowProps & { onEdit: () => void }) {
  const t = useT();

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate font-medium">{group.name}</p>
        <p className="text-muted text-xs">{t.categories.groups.count(count)}</p>
      </div>
      <RowActions name={group.name} onEdit={onEdit} onDelete={() => deleteGroup(group.id)} />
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
