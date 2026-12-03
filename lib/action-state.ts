import type { z } from "zod";

// Contrato común de las Server Actions usadas con useActionState.

export type ActionState<TField extends string = string> =
  | { status: "idle" }
  | { status: "success"; message?: string }
  | { status: "error"; message: string; fieldErrors?: Partial<Record<TField, string[]>> };

export const initialActionState: ActionState = { status: "idle" };

export function validationError<T>(error: z.ZodError<T>, message: string): ActionState {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { status: "error", message, fieldErrors };
}
