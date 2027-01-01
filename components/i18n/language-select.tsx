"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Flag } from "./flags";
import { changeLocale, cn, LOCALE_NAMES, LOCALES, type Locale, useLocale, useT } from "@/lib";

/**
 * Selector de idioma. Guarda la elección en una cookie y recarga la página en ese idioma.
 * - `default` (menú de usuario): control segmentado ES / EN / DE, como el de tema.
 * - `full` (perfil): mismo control a todo el ancho, con el nombre de cada idioma.
 * - `landing`: botón compacto con globo y un panel oscuro (el <select> nativo no respeta el tema).
 */
export function LanguageSelect({ variant = "default" }: { variant?: "default" | "full" | "landing" }) {
  if (variant === "landing") return <LanguageMenu />;
  return variant === "full" ? <LanguageOptions /> : <LanguageSegments />;
}

function select(current: Locale, next: Locale) {
  if (next !== current) changeLocale(next);
}

function LanguageSegments() {
  const locale = useLocale();
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted">{t.nav.language}</span>
      <div
        role="radiogroup"
        aria-label={t.nav.language}
        className="border-border bg-background flex shrink-0 rounded-lg border p-0.5"
      >
        {LOCALES.map((code) => (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={locale === code}
            aria-label={LOCALE_NAMES[code]}
            title={LOCALE_NAMES[code]}
            lang={code}
            onClick={() => select(locale, code)}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium uppercase transition",
              "focus-visible:outline-ring focus-visible:outline-2",
              locale === code ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground",
            )}
          >
            <Flag locale={code} className="h-3 w-[1.125rem]" />
            {code}
          </button>
        ))}
      </div>
    </div>
  );
}

function LanguageOptions() {
  const locale = useLocale();
  const t = useT();
  return (
    <div
      role="radiogroup"
      aria-label={t.nav.language}
      className="border-border bg-background flex rounded-lg border p-0.5 text-sm"
    >
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          role="radio"
          aria-checked={locale === code}
          lang={code}
          onClick={() => select(locale, code)}
          className={cn(
            "flex flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 transition sm:flex-row sm:gap-2 sm:px-3 sm:py-1.5",
            "focus-visible:outline-ring focus-visible:outline-2",
            locale === code ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground",
          )}
        >
          <Flag locale={code} className="h-3 w-[1.125rem]" />
          {LOCALE_NAMES[code]}
        </button>
      ))}
    </div>
  );
}

function LanguageMenu() {
  const locale = useLocale();
  const t = useT();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);

  // Al abrir, el foco va a la opción actual.
  useEffect(() => {
    if (open) itemsRef.current[LOCALES.indexOf(locale)]?.focus();
  }, [open, locale]);

  // Cierra con clic fuera o Escape.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function onMenuKeyDown(event: React.KeyboardEvent) {
    const items = itemsRef.current;
    const index = items.findIndex((el) => el === document.activeElement);
    const move = (to: number) => items[(to + items.length) % items.length]?.focus();
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(items.length - 1);
    else if (event.key === "Tab") setOpen(false);
    else return;
    if (event.key !== "Tab") event.preventDefault();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t.nav.language}: ${LOCALE_NAMES[locale]}`}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium text-slate-200 backdrop-blur transition",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300",
          open ? "border-white/25 bg-white/15" : "border-white/15 bg-white/5 hover:bg-white/10",
        )}
      >
        <Flag locale={locale} />
        <span className="uppercase">{locale}</span>
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          fill="currentColor"
          className={cn("size-3.5 text-slate-400 transition", open && "rotate-180")}
        >
          <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t.nav.language}
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-xl border border-white/10 bg-slate-950/90 p-1 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md"
        >
          {LOCALES.map((code, i) => {
            const active = code === locale;
            return (
              <button
                key={code}
                ref={(el) => {
                  itemsRef.current[i] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                lang={code}
                onClick={() => {
                  setOpen(false);
                  select(locale, code);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition outline-none",
                  "focus-visible:bg-white/10",
                  active ? "text-white" : "text-slate-300 hover:bg-white/5 hover:text-white",
                )}
              >
                <Flag locale={code} className="h-4 w-6" />
                <span className="flex-1">{LOCALE_NAMES[code]}</span>
                {active && (
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    className="size-4 text-cyan-300"
                  >
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
