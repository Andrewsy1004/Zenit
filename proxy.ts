import { NextResponse, type NextRequest } from "next/server";

// MODO DEMO: acceso libre, el proxy deja pasar todo.
// AUTH: al conectar Neon, descomentar el chequeo de cookie.

// Chequeo optimista: solo mira si existe la cookie de sesión de Auth.js.
// La autorización real ocurre en cada query y Server Action (lib/auth).
// const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function proxy(request: NextRequest) {
  // AUTH:
  // const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
  // if (!hasSession) {
  //   const url = new URL("/login", request.url);
  //   url.searchParams.set("callbackUrl", request.nextUrl.pathname + request.nextUrl.search);
  //   return NextResponse.redirect(url);
  // }
  return NextResponse.next();
}

export const config = {
  // Todo excepto la landing (/), login, auth de Auth.js y estáticos.
  matcher: ["/((?!$|login|api/auth|_next/static|_next/image|icon.svg).*)"],
};
