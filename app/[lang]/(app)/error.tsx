"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui";
import { useT } from "@/lib";

// RF-07: error con reintento.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-16 text-center">
      <p className="font-medium">{t.common.genericError}</p>
      <Button onClick={() => retry()}>{t.common.retry}</Button>
    </div>
  );
}
