"use client";

import { useActionState, useEffect } from "react";

import { Button, Field, FormMessage, Input } from "@/components/ui";
import { initialActionState, useT } from "@/lib";

import { addContribution } from "../actions";

type Props = {
  goalId: string;
  kind: "deposit" | "withdraw";
  today: string;
  onDone: () => void;
};

export function ContributionForm({ goalId, kind, today, onDone }: Props) {
  const [state, action, pending] = useActionState(addContribution, initialActionState);
  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const t = useT();
  const msg = t.goals;

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="bg-background grid gap-3 rounded-lg p-3 sm:grid-cols-2" noValidate>
      <input type="hidden" name="goalId" value={goalId} />
      <input type="hidden" name="kind" value={kind} />
      <Field label={msg.amount} errors={errors?.amount}>
        {(p) => <Input {...p} name="amount" inputMode="decimal" required autoComplete="off" autoFocus />}
      </Field>
      <Field label={msg.date} errors={errors?.date}>
        {(p) => <Input {...p} name="date" type="date" required defaultValue={today} />}
      </Field>
      <div className="sm:col-span-2">
        <Field label={`${msg.note} (${t.common.optional})`} errors={errors?.note}>
          {(p) => <Input {...p} name="note" maxLength={140} autoComplete="off" />}
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:flex">
        <Button type="submit" disabled={pending} variant={kind === "withdraw" ? "secondary" : "primary"}>
          {pending ? t.common.saving : kind === "withdraw" ? msg.withdraw : msg.contribute}
        </Button>
        <Button variant="ghost" onClick={onDone} disabled={pending}>
          {msg.cancel}
        </Button>
      </div>
      {state.status === "error" && (
        <div className="sm:col-span-2">
          <FormMessage status="error" message={state.message} />
        </div>
      )}
    </form>
  );
}
