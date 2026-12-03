"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui";
import { t } from "@/lib";

import { deleteTransaction } from "../actions";

export function DeleteTransactionButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => startTransition(async () => void (await deleteTransaction(id)))}
    >
      {t.common.delete}
    </Button>
  );
}
