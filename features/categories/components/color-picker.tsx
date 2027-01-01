"use client";

import { useId, useState } from "react";

import { useT } from "@/lib";

import { CATEGORY_COLORS } from "../schemas";

/** Paleta sugerida más un color libre. El valor enviado (`color`) es siempre el del selector libre. */
export function ColorPicker({ initial, errors }: { initial: string; errors?: string[] }) {
  const t = useT();
  const errorId = useId();
  const [color, setColor] = useState(initial.toLowerCase());

  return (
    <fieldset className="flex flex-col" aria-describedby={errors?.length ? errorId : undefined}>
      <legend className="mb-2 text-sm font-medium">{t.categories.color}</legend>
      <div className="flex flex-wrap items-center gap-3">
        {CATEGORY_COLORS.map((swatch) => (
          <label key={swatch} className="relative cursor-pointer">
            <input
              type="radio"
              name="swatch"
              value={swatch}
              checked={color === swatch}
              onChange={() => setColor(swatch)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className="ring-offset-surface peer-checked:ring-foreground peer-focus-visible:outline-ring block size-7 rounded-full ring-offset-2 transition peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4"
              style={{ backgroundColor: swatch }}
            />
            <span className="sr-only">{swatch}</span>
          </label>
        ))}
        <label className="border-border hover:bg-background flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-2 text-xs font-medium">
          <input
            type="color"
            name="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            className="size-5 cursor-pointer border-0 bg-transparent p-0"
          />
          {t.categories.customColor}
        </label>
      </div>
      {errors && errors.length > 0 && (
        <p id={errorId} className="text-danger mt-1.5 text-xs">
          {errors.join(" ")}
        </p>
      )}
    </fieldset>
  );
}
