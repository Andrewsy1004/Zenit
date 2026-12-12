import Link from "next/link";

import { signOut } from "@/auth";
import { ThemeModeSwitch } from "@/components/theme";
import { Avatar } from "@/components/ui";
import { LanguageSelect } from "@/components/i18n";
import { getT, requireUser } from "@/lib/server";

import { UserDropdown } from "./user-dropdown";

export async function UserMenu() {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  const firstName = user.name?.trim().split(/\s+/)[0] ?? user.email?.split("@")[0] ?? "";

  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <UserDropdown
      label={t.nav.userMenu}
      trigger={
        <>
          <Avatar name={user.name} email={user.email} image={user.image} size={28} />
          <span className="hidden max-w-24 truncate text-sm font-medium sm:inline">{firstName}</span>
        </>
      }
    >
      <div className="border-border bg-surface absolute right-0 z-20 mt-2 w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-(--radius-card) border shadow-lg">
        <div className="flex items-center gap-3 p-4">
          <Avatar name={user.name} email={user.email} image={user.image} size={40} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name ?? user.email}</p>
            {user.name && <p className="text-muted truncate text-xs">{user.email}</p>}
          </div>
        </div>
        <div className="border-border border-t px-3 py-3">
          <ThemeModeSwitch />
        </div>
        <div className="border-border border-t px-3 py-3">
          <LanguageSelect />
        </div>
        <div className="border-border border-t p-1 text-sm">
          <Link href="/perfil" className="hover:bg-background block rounded-md px-3 py-2">
            {t.nav.profile}
          </Link>
          <Link href="/perfil#apariencia" className="hover:bg-background block rounded-md px-3 py-2">
            {t.profile.appearance}
          </Link>
          <form action={signOutAction}>
            <button
              type="submit"
              className="text-danger hover:bg-background w-full rounded-md px-3 py-2 text-left"
            >
              {t.nav.signOut}
            </button>
          </form>
        </div>
      </div>
    </UserDropdown>
  );
}
