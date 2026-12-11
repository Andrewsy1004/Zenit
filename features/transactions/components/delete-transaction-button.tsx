"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui";
import { useT } from "@/lib";

import { deleteTransaction } from "../actions";

export function DeleteTransactionButton({ id }: { id: string }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => startTransition(async () => void (await deleteTransaction(id)))}
    >
      {/* En móvil solo ícono; el texto queda para lectores de pantalla. */}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 sm:hidden"
      >
        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
      </svg>
      <span className="sr-only sm:not-sr-only">{t.common.delete}</span>
    </Button>
  );
}
