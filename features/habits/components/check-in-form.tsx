"use client";

import { useActionState, useEffect, useTransition } from "react";

import { Button, Field, FormMessage, Input } from "@/components/ui";
import { cn, initialActionState, useT } from "@/lib";

import { deleteCheckIn, saveCheckIn } from "../actions";
import type { HabitCheckInDTO } from "../types";

type Props = {
  habitId: string;
  /** Día a registrar (YYYY-MM-DD). */
  date: string;
  /** Hoy (YYYY-MM-DD): tope del selector de fecha. */
  today: string;
  /** Registro existente de ese día, si lo hay. */
  checkIn?: HabitCheckInDTO;
  /** Muestra el selector de fecha (registrar otro día). */
  editableDate?: boolean;
  /** Minutos sugeridos cuando no hay registro (objetivo del hábito). */
  suggestedMinutes?: number | null;
  onDone: () => void;
};

const textareaClass = cn(
  "min-h-16 w-full rounded-lg border border-border bg-surface px-3 py-2 text-base sm:text-sm",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
  "aria-invalid:border-danger",
);

export function CheckInForm({
  habitId,
  date,
  today,
  checkIn,
  editableDate,
  suggestedMinutes,
  onDone,
}: Props) {
  const [state, action, pending] = useActionState(saveCheckIn, initialActionState);
  const [removing, startRemove] = useTransition();
  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const t = useT();
  const msg = t.habits;
  const busy = pending || removing;

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  const remove = () => {
    if (!checkIn) return;
    startRemove(async () => {
      await deleteCheckIn(checkIn.id);
      onDone();
    });
  };

  return (
    <form action={action} className="bg-background grid gap-3 rounded-lg p-3 sm:grid-cols-2" noValidate>
      <input type="hidden" name="habitId" value={habitId} />
      {editableDate ? (
        <Field label={msg.date} errors={errors?.date}>
          {(p) => <Input {...p} name="date" type="date" required max={today} defaultValue={date} />}
        </Field>
      ) : (
        <input type="hidden" name="date" value={date} />
      )}
      <Field label={msg.minutes} errors={errors?.minutes}>
        {(p) => (
          <Input
            {...p}
            name="minutes"
            type="number"
            inputMode="numeric"
            min={0}
            max={1440}
            step={1}
            autoFocus
            defaultValue={checkIn?.minutes ?? suggestedMinutes ?? undefined}
          />
        )}
      </Field>
      <div className="sm:col-span-2">
        <Field label={`${msg.comment} (${t.common.optional})`} errors={errors?.comment}>
          {(p) => (
            <textarea
              {...p}
              name="comment"
              maxLength={500}
              rows={2}
              placeholder={msg.commentPlaceholder}
              defaultValue={checkIn?.comment ?? undefined}
              className={textareaClass}
            />
          )}
        </Field>
      </div>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="submit" disabled={busy}>
          {pending ? t.common.saving : msg.saveCheckIn}
        </Button>
        <Button variant="ghost" onClick={onDone} disabled={busy}>
          {msg.cancel}
        </Button>
        {checkIn && (
          <Button variant="ghost" onClick={remove} disabled={busy} className="text-danger sm:ml-auto">
            {msg.removeCheckIn}
          </Button>
        )}
      </div>
      {state.status === "error" && (
        <div className="sm:col-span-2">
          <FormMessage status="error" message={state.message} />
        </div>
      )}
    </form>
  );
}
