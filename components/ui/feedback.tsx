import type { ReactNode } from "react";

import { cn } from "@/lib";

/** RF-07: estado vacío con acción. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="border-border flex flex-col items-center gap-2 rounded-(--radius-card) border border-dashed px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="text-muted text-sm">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** RF-07: skeleton de carga. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("bg-border/60 animate-pulse rounded-lg", className)} />;
}

export function FormMessage({ status, message }: { status: "success" | "error"; message: string }) {
  return (
    <p
      role={status === "error" ? "alert" : "status"}
      className={cn("text-sm", status === "error" ? "text-danger" : "text-income")}
    >
      {message}
    </p>
  );
}
