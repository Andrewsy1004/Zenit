"use client";

import { useActionState, useEffect, useRef } from "react";

import { Button, Field, FormMessage, Input } from "@/components/ui";
import { cn, initialActionState, useT } from "@/lib";

import { createHabit, updateHabit } from "../actions";
import { ALL_DAYS } from "../domain";
import { HABIT_COLORS } from "../schemas";
import type { HabitDTO } from "../types";

type Props = {
  /** Si viene, el formulario edita ese hábito. */
  habit?: HabitDTO;
  onDone?: () => void;
};

/** Lunes a domingo (valores getUTCDay). */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

const textareaClass = cn(
  "min-h-20 w-full rounded-lg border border-border bg-surface px-3 py-2 text-base sm:text-sm",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
  "aria-invalid:border-danger",
);

export function HabitForm({ habit, onDone }: Props) {
  const [state, action, pending] = useActionState(
    habit ? updateHabit.bind(null, habit.id) : createHabit,
    initialActionState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const t = useT();
  const msg = t.habits;

  useEffect(() => {
    if (state.status !== "success") return;
    if (habit) onDone?.();
    else formRef.current?.reset();
  }, [state, habit, onDone]);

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
            defaultValue={habit?.name}
          />
        )}
      </Field>
      <Field label={msg.targetMinutes} errors={errors?.targetMinutes} hint={msg.targetMinutesHint}>
        {(p) => (
          <Input
            {...p}
            name="targetMinutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            step={1}
            defaultValue={habit?.targetMinutes ?? undefined}
          />
        )}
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
              defaultValue={habit?.description ?? undefined}
              className={textareaClass}
            />
          )}
        </Field>
      </div>
      <fieldset
        className="flex flex-col gap-1.5 sm:col-span-2"
        aria-describedby="habit-schedule-hint"
        aria-invalid={errors?.scheduleDays ? true : undefined}
      >
        <legend className="mb-1.5 text-sm font-medium">{msg.scheduleDays}</legend>
        <div className="flex flex-wrap gap-2">
          {WEEK.map((day) => (
            <label key={day} className="relative cursor-pointer" title={msg.weekdayName[day]}>
              <input
                type="checkbox"
                name="scheduleDays"
                value={day}
                defaultChecked={(habit?.scheduleDays ?? ALL_DAYS).includes(day)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="border-border text-muted peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-ring flex size-9 items-center justify-center rounded-full border text-sm font-medium transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
              >
                {msg.weekdayShort[day]}
              </span>
              <span className="sr-only">{msg.weekdayName[day]}</span>
            </label>
          ))}
        </div>
        <p id="habit-schedule-hint" className="text-muted text-xs">
          {msg.scheduleHint}
        </p>
        {errors?.scheduleDays && <p className="text-danger text-xs">{errors.scheduleDays[0]}</p>}
      </fieldset>
      <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium">{msg.color}</legend>
        <div className="flex flex-wrap gap-2">
          {HABIT_COLORS.map((color, index) => (
            <label key={color} className="relative cursor-pointer">
              <input
                type="radio"
                name="color"
                value={color}
                defaultChecked={habit ? habit.color === color : index === 0}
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
          {pending ? t.common.saving : habit ? msg.save : msg.create}
        </Button>
        {habit && (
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
