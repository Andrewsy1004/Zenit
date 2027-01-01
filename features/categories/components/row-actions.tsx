"use client";

import { useState, useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui";
import { type ActionState, useT } from "@/lib";

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "size-4 shrink-0",
} as const;

const EditIcon = () => (
  <svg {...iconProps}>
    <path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4" />
  </svg>
);
const ArchiveIcon = () => (
  <svg {...iconProps}>
    <path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4" />
  </svg>
);
const RestoreIcon = () => (
  <svg {...iconProps}>
    <path d="M4 5v5h5M4.5 10a8 8 0 1 1-.5 4" />
  </svg>
);
const DeleteIcon = () => (
  <svg {...iconProps}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </svg>
);

type RowActionsProps = {
  /** Nombre del elemento: distingue los botones de cada fila en lectores de pantalla. */
  name: string;
  onEdit: () => void;
  onDelete: () => Promise<ActionState>;
  archive?: { archived: boolean; onToggle: () => Promise<ActionState> };
};

/** Acciones de una fila: editar, archivar (opcional) y eliminar con confirmación. */
export function RowActions({ name, onEdit, onDelete, archive }: RowActionsProps) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // "returned": se cerró la confirmación; el foco vuelve al botón Eliminar.
  const [mode, setMode] = useState<"idle" | "confirm" | "returned">("idle");

  const run = (action: () => Promise<ActionState>) =>
    startTransition(async () => {
      const result = await action();
      setError(result.status === "error" ? (result.message ?? t.common.genericError) : null);
      setMode((current) => (current === "confirm" ? "returned" : current));
    });

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      {mode === "confirm" ? (
        <div
          role="group"
          aria-label={`${t.common.confirmDelete} ${name}`}
          className="flex items-center gap-1"
        >
          <span className="text-muted mr-1 hidden text-xs sm:inline">{t.common.confirmDelete}</span>
          <Button size="sm" variant="danger" disabled={pending} onClick={() => run(onDelete)}>
            {t.common.delete}
          </Button>
          <Button size="sm" variant="ghost" autoFocus disabled={pending} onClick={() => setMode("returned")}>
            {t.common.cancel}
          </Button>
        </div>
      ) : (
        <div className="flex gap-1">
          <IconButton label={t.common.edit} name={name} disabled={pending} onClick={onEdit}>
            <EditIcon />
          </IconButton>
          {archive && (
            <IconButton
              label={archive.archived ? t.categories.unarchive : t.categories.archive}
              name={name}
              disabled={pending}
              onClick={() => run(archive.onToggle)}
            >
              {archive.archived ? <RestoreIcon /> : <ArchiveIcon />}
            </IconButton>
          )}
          <IconButton
            label={t.common.delete}
            name={name}
            disabled={pending}
            autoFocus={mode === "returned"}
            className="hover:text-danger"
            onClick={() => {
              setError(null);
              setMode("confirm");
            }}
          >
            <DeleteIcon />
          </IconButton>
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger max-w-56 text-right text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

function IconButton({
  label,
  name,
  className = "hover:text-foreground",
  children,
  ...props
}: {
  label: string;
  name: string;
  className?: string;
  disabled: boolean;
  autoFocus?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      size="sm"
      variant="ghost"
      title={label}
      aria-label={`${label}: ${name}`}
      className={`text-muted w-8 px-0! ${className}`}
      {...props}
    >
      {children}
    </Button>
  );
}
