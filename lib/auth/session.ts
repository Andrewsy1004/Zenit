import "server-only";

// MODO DEMO: acceso libre, todas las funciones devuelven el usuario demo.
// AUTH: al conectar Neon, borrar el bloque "MODO DEMO" y descomentar el bloque "AUTH" de cada función.

// AUTH:
// import { redirect } from "next/navigation";
//
// import { auth } from "@/auth";

import { DEMO_USER } from "../mock";

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

/** Usuario de la sesión o `null`. Lee cookies: llamar detrás de un <Suspense>. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // MODO DEMO:
  return { ...DEMO_USER };

  // AUTH:
  // const session = await auth();
  // const user = session?.user;
  // if (!user?.id) return null;
  // return {
  //   id: user.id,
  //   name: user.name ?? null,
  //   email: user.email ?? null,
  //   image: user.image ?? null,
  // };
}

/** Usuario de la sesión; si no hay, redirige a /login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  // AUTH:
  // if (!user) redirect("/login");
  return user!;
}

/** Para Server Actions: devuelve el id del usuario o lanza. Nunca confiar en el cliente. */
export async function requireUserId(): Promise<string> {
  const user = await getCurrentUser();
  if (!user) throw new Error("No autorizado");
  return user.id;
}
