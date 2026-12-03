import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/brand";
import { Skeleton } from "@/components/ui";
import { t } from "@/lib";

import { BottomNav, NavLinks } from "./nav-links";
import { UserMenu } from "./user-menu";

const NAV = [
  { href: "/resumen", label: t.nav.dashboard },
  { href: "/movimientos", label: t.nav.transactions },
  { href: "/metas", label: t.nav.goals },
  { href: "/categorias", label: t.nav.categories },
] as const;

// El shell es estático (entra al static shell); solo el menú de usuario lee la sesión.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-border bg-surface/80 sticky top-0 z-10 border-b backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-4">
          <Link href="/" aria-label="Zenit, inicio" className="flex h-full shrink-0 items-center">
            <Logo className="text-base leading-none" markClassName="size-7" />
          </Link>
          <div aria-hidden className="bg-border hidden h-6 w-px sm:block" />
          <NavLinks items={NAV} />
          <div className="ml-auto">
            <Suspense fallback={<Skeleton className="h-9 w-20 rounded-full" />}>
              <UserMenu />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:py-8">{children}</main>
      <BottomNav items={NAV} />
    </div>
  );
}
