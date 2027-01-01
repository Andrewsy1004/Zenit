import { useLayoutEffect, useRef } from "react";

/**
 * Desplaza en horizontal el contenedor hasta su hijo `[data-scroll-target]` (la semana más reciente).
 * En móvil los calendarios no caben y, sin esto, abren por las semanas más antiguas.
 */
export function useScrollToTarget<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const target = el?.querySelector("[data-scroll-target]");
    if (!el || !target) return;
    el.scrollLeft += target.getBoundingClientRect().right - el.getBoundingClientRect().right + 4;
  }, [key]);
  return ref;
}
