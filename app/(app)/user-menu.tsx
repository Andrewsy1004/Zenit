import Link from "next/link";

// AUTH: descomentar al conectar Neon.
// import { signOut } from "@/auth";
// import { Button } from "@/components/ui";
import { t } from "@/lib";
import { requireUser } from "@/lib/server";

export async function UserMenu() {
  const user = await requireUser();

  // AUTH:
  // async function signOutAction() {
  //   "use server";
  //   await signOut({ redirectTo: "/login" });
  // }

  return (
    // AUTH: reemplazar el <div> por este formulario.
    // <form action={signOutAction} className="flex items-center gap-3">
    //   <span className="hidden max-w-40 truncate text-sm text-muted sm:inline">{user.name ?? user.email}</span>
    //   <Button type="submit" size="sm" variant="ghost">
    //     {t.nav.signOut}
    //   </Button>
    // </form>
    <div className="flex items-center gap-3">
      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{t.auth.demoBadge}</span>
      <span className="hidden max-w-40 truncate text-sm text-muted sm:inline">{user.name ?? user.email}</span>
      <Link href="/login" className="text-sm text-muted hover:text-foreground">
        Login
      </Link>
    </div>
  );
}
