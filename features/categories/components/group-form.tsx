"use client";

import { useActionState, useEffect, useRef } from "react";

import { Button, Field, FormMessage, Input } from "@/components/ui";
import { initialActionState, useT } from "@/lib";

import { createGroup } from "../actions";

export function GroupForm() {
  const [state, action, pending] = useActionState(createGroup, initialActionState);
  const t = useT();
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-3" noValidate>
      <Field label={t.categories.groups.name} errors={errors?.name}>
        {(p) => <Input {...p} name="name" required maxLength={40} autoComplete="off" />}
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? t.common.saving : t.categories.groups.new}
        </Button>
        {state.status !== "idle" && state.message && (
          <FormMessage status={state.status} message={state.message} />
        )}
      </div>
    </form>
  );
}
