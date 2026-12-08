import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

/** Usuario de la sesión o `null`. Lee cookies: llamar detrás de un <Suspense>. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Auth.js genera un token CSRF con crypto.getRandomValues() tras leer headers(); con Cache
  // Components esa lectura aleatoria rompe el prerender en runtime. `io()` la saca del prerender.
  await io();
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return null;
  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    image: user.image ?? null,
  };
}

/** Usuario de la sesión; si no hay, redirige a /login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Para Server Actions: devuelve el id del usuario o lanza. Nunca confiar en el cliente. */
export async function requireUserId(): Promise<string> {
  const user = await getCurrentUser();
  if (!user) throw new Error("No autorizado");
  return user.id;
}
