"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";

import { cn, stripLocalePrefix, useT } from "@/lib";

type NavItem = { href: string; label: string };
type SectionId = "finance" | "habits";
type Section = { label: string; home: string; items: readonly NavItem[] };
export type Sections = Record<SectionId, Section>;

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

const ICONS: Record<string, ReactElement> = {
  "/resumen": (
    <svg {...iconProps}>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  ),
  "/movimientos": (
    <svg {...iconProps}>
      <path d="M7 4v16m0 0-3-3m3 3 3-3" />
      <path d="M17 20V4m0 0-3 3m3-3 3 3" />
    </svg>
  ),
  "/metas": (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </svg>
  ),
  "/categorias": (
    <svg {...iconProps}>
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" />
      <circle cx="8" cy="8" r="1.2" />
    </svg>
  ),
  "/habitos": (
    <svg {...iconProps}>
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M3 9h18M8 2v4M16 2v4" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  ),
  "/habitos/estadisticas": (
    <svg {...iconProps}>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  ),
};

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** Sección activa según la URL. Fuera de /habitos (incluido /perfil) se muestran las finanzas. */
function useSection(sections: Sections): Section {
  const pathname = stripLocalePrefix(usePathname());
  return matches(pathname, sections.habits.home) ? sections.habits : sections.finance;
}

/** Activo = el href más específico que coincide (así "/habitos" no se marca en "/habitos/estadisticas"). */
function useIsActive(items: readonly NavItem[]) {
  const pathname = stripLocalePrefix(usePathname());
  const best = items
    .filter((item) => matches(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return (href: string) => best?.href === href;
}

/** Selector Finanzas | Hábitos del header (todas las pantallas). */
export function SectionSwitcher({ sections }: { sections: Sections }) {
  const current = useSection(sections);
  const t = useT();
  return (
    <nav
      aria-label={t.nav.sections}
      className="bg-background flex shrink-0 rounded-lg p-0.5 text-xs font-medium sm:text-sm"
    >
      {(Object.values(sections) as Section[]).map((section) => {
        const active = section === current;
        return (
          <Link
            key={section.home}
            href={section.home}
            aria-current={active ? "true" : undefined}
            className={cn(
              "rounded-md px-2.5 py-1 whitespace-nowrap transition sm:px-3",
              "focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-1",
              active ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground",
            )}
          >
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Pestañas en el header; solo desde `sm:`. En móvil se usa `BottomNav`. */
export function NavLinks({ sections }: { sections: Sections }) {
  const { items } = useSection(sections);
  const isActive = useIsActive(items);
  return (
    <nav aria-label="Principal" className="hidden h-full flex-1 items-stretch gap-1 text-sm sm:flex">
      {items.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-2 px-3 font-medium whitespace-nowrap transition",
              "focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
              active ? "text-primary" : "text-muted hover:text-foreground",
            )}
          >
            {ICONS[item.href]}
            <span>{item.label}</span>
            <span
              aria-hidden
              className={cn(
                "bg-primary absolute inset-x-2 bottom-0 h-0.5 rounded-full transition-opacity",
                active ? "opacity-100" : "opacity-0",
              )}
            />
          </Link>
        );
      })}
    </nav>
  );
}

/** Barra inferior fija para móvil (oculta desde `sm:`). */
export function BottomNav({ sections }: { sections: Sections }) {
  const { items } = useSection(sections);
  const isActive = useIsActive(items);
  return (
    <nav
      aria-label="Principal"
      className="border-border bg-surface/90 fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className="grid auto-cols-fr grid-flow-col">
        {items.map((item) => {
          const active = isActive(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition [&>svg]:size-5",
                  "focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
                  active ? "text-primary" : "text-muted",
                )}
              >
                {ICONS[item.href]}
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
