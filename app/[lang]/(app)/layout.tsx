import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/brand";
import { Skeleton } from "@/components/ui";
import type { Dictionary } from "@/lib";
import { getT } from "@/lib/server";

import { BottomNav, NavLinks, SectionSwitcher, type Sections } from "./nav-links";
import { UserMenu } from "./user-menu";

// Dos secciones independientes que comparten sesión, perfil y tema. La activa sale de la URL.
function sections(t: Dictionary): Sections {
  return {
    finance: {
      label: t.nav.finance,
      home: "/resumen",
      items: [
        { href: "/resumen", label: t.nav.dashboard },
        { href: "/movimientos", label: t.nav.transactions },
        { href: "/metas", label: t.nav.goals },
        { href: "/categorias", label: t.nav.categories },
      ],
    },
    habits: {
      label: t.nav.habits,
      home: "/habitos",
      items: [
        { href: "/habitos", label: t.nav.habitsToday },
        { href: "/habitos/estadisticas", label: t.nav.habitsStats },
      ],
    },
  };
}

// El shell es estático (entra al static shell); solo el menú de usuario lee la sesión.
export default async function AppLayout({ children }: LayoutProps<"/[lang]">) {
  const t = await getT();
  const SECTIONS = sections(t);
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-border bg-surface/80 sticky top-0 z-10 border-b backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-4">
          <Link href="/" aria-label={t.nav.home} className="flex h-full shrink-0 items-center">
            {/* En teléfonos angostos solo el símbolo: el selector y el avatar no caben con el nombre. */}
            <Logo
              className="text-base leading-none"
              markClassName="size-7"
              labelClassName="max-[399px]:hidden"
            />
          </Link>
          <div aria-hidden className="bg-border hidden h-6 w-px sm:block" />
          {/* La navegación lee la URL: en rutas dinámicas (/habitos/[id]) eso solo se sabe por request. */}
          <Suspense fallback={<Skeleton className="h-8 w-40 rounded-lg" />}>
            <SectionSwitcher sections={SECTIONS} />
          </Suspense>
          <Suspense fallback={<div className="hidden flex-1 sm:block" />}>
            <NavLinks sections={SECTIONS} />
          </Suspense>
          <div className="ml-auto">
            <Suspense fallback={<Skeleton className="h-9 w-20 rounded-full" />}>
              <UserMenu />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:py-8">{children}</main>
      <Suspense fallback={<div aria-hidden className="fixed inset-x-0 bottom-0 h-16 sm:hidden" />}>
        <BottomNav sections={SECTIONS} />
      </Suspense>
    </div>
  );
}
