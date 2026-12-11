"use client";

import { useActionState, useEffect, useRef } from "react";

import { Button, Field, FormMessage, Input } from "@/components/ui";
import { cn, initialActionState, toMajorUnits, useT } from "@/lib";

import { createGoal, updateGoal } from "../actions";
import { GOAL_COLORS } from "../schemas";
import type { GoalDTO } from "../types";

type Props = {
  /** YYYY-MM-DD del servidor: fecha de inicio por defecto. */
  today: string;
  /** Si viene, el formulario edita esa meta. */
  goal?: GoalDTO;
  onDone?: () => void;
};

const textareaClass = cn(
  "min-h-20 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
  "aria-invalid:border-danger",
);

/** Monto en unidades menores al formato que acepta parseMoneyInput ("1250000,5"). */
const toInput = (minor: number) => String(toMajorUnits(minor)).replace(".", ",");

export function GoalForm({ today, goal, onDone }: Props) {
  const [state, action, pending] = useActionState(
    goal ? updateGoal.bind(null, goal.id) : createGoal,
    initialActionState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const t = useT();
  const msg = t.goals;

  useEffect(() => {
    if (state.status !== "success") return;
    if (goal) onDone?.();
    else formRef.current?.reset();
  }, [state, goal, onDone]);

  return (
    <form ref={formRef} action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label={msg.name} errors={errors?.name}>
        {(p) => (
          <Input
            {...p}
            name="name"
            required
            maxLength={60}
            autoComplete="off"
            placeholder={msg.namePlaceholder}
            defaultValue={goal?.name}
          />
        )}
      </Field>
      <Field label={msg.target} errors={errors?.targetAmount} hint={msg.targetHint}>
        {(p) => (
          <Input
            {...p}
            name="targetAmount"
            inputMode="decimal"
            required
            autoComplete="off"
            defaultValue={goal ? toInput(goal.targetAmount) : undefined}
          />
        )}
      </Field>
      <Field label={msg.startDate} errors={errors?.startDate}>
        {(p) => (
          <Input {...p} name="startDate" type="date" required defaultValue={goal?.startDate ?? today} />
        )}
      </Field>
      <Field label={msg.targetDate} errors={errors?.targetDate}>
        {(p) => <Input {...p} name="targetDate" type="date" required defaultValue={goal?.targetDate} />}
      </Field>
      <div className="sm:col-span-2">
        <Field label={`${msg.description} (${t.common.optional})`} errors={errors?.description}>
          {(p) => (
            <textarea
              {...p}
              name="description"
              maxLength={280}
              rows={2}
              placeholder={msg.descriptionPlaceholder}
              defaultValue={goal?.description ?? undefined}
              className={textareaClass}
            />
          )}
        </Field>
      </div>
      <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium">{msg.color}</legend>
        <div className="flex flex-wrap gap-2">
          {GOAL_COLORS.map((color, index) => (
            <label key={color} className="relative cursor-pointer">
              <input
                type="radio"
                name="color"
                value={color}
                defaultChecked={goal ? goal.color === color : index === 0}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="ring-offset-surface peer-checked:ring-foreground peer-focus-visible:outline-ring block size-8 rounded-full ring-offset-2 transition peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4"
                style={{ backgroundColor: color }}
              />
              <span className="sr-only">{color}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row">
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? t.common.saving : goal ? msg.save : msg.create}
        </Button>
        {goal && (
          <Button variant="ghost" onClick={onDone} disabled={pending} className="w-full sm:w-auto">
            {msg.cancel}
          </Button>
        )}
      </div>
      {state.status !== "idle" && state.message && (
        <div className="sm:col-span-2">
          <FormMessage status={state.status} message={state.message} />
        </div>
      )}
    </form>
  );
}
