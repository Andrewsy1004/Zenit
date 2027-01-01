import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib";

// 16px en móvil: con menos, iOS hace zoom al enfocar el campo.
const controlClass = cn(
  "h-10 w-full rounded-lg border border-border bg-surface px-3 text-base sm:text-sm",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
  "aria-invalid:border-danger",
);

type FieldProps = {
  label: string;
  errors?: string[];
  hint?: string;
  /** Recibe id y props aria para asociar etiqueta y errores al control (RF-08). */
  children: (control: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
};

export function Field({ label, errors, hint, children }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const hasError = Boolean(errors?.length);
  const describedBy = [hint && hintId, hasError && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({ id, "aria-invalid": hasError ? true : undefined, "aria-describedby": describedBy })}
      {hint && (
        <p id={hintId} className="text-muted text-xs">
          {hint}
        </p>
      )}
      {hasError && (
        <p id={errorId} className="text-danger text-xs">
          {errors!.join(" ")}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClass, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(controlClass, className)} {...props} />;
}
