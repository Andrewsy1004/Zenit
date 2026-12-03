import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/brand";
import { Skeleton } from "@/components/ui";
import { t } from "@/lib";

import { UserMenu } from "./user-menu";

const NAV = [
  { href: "/resumen", label: t.nav.dashboard },
  { href: "/movimientos", label: t.nav.transactions },
  { href: "/categorias", label: t.nav.categories },
] as const;

// El shell es estático (entra al static shell); solo el menú de usuario lee la sesión.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <Link href="/" aria-label="Zenit, inicio">
            <Logo markClassName="size-6" />
          </Link>
          <nav aria-label="Principal" className="flex flex-1 gap-1 overflow-x-auto text-sm">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="rounded-md px-3 py-1.5 text-muted hover:bg-background hover:text-foreground">
                {item.label}
              </Link>
            ))}
          </nav>
          <Suspense fallback={<Skeleton className="h-8 w-24" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}
