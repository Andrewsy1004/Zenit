import type { es } from "./es";

/** Ensancha los literales de `as const`: otro idioma debe tener la misma forma, no los mismos textos. */
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : { readonly [K in keyof T]: Widen<T[K]> };

/** Forma de un diccionario de la UI. El español (`es.ts`) es la referencia. */
export type Dictionary = Widen<typeof es>;
