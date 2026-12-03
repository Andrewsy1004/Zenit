import { NextResponse, type NextRequest } from "next/server";

// Chequeo optimista: solo mira si existe la cookie de sesión de Auth.js.
// La autorización real ocurre en cada query y Server Action (lib/auth).
const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export function proxy(request: NextRequest) {
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
  if (!hasSession) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Todo excepto la landing (/), login, auth de Auth.js y estáticos.
  matcher: ["/((?!$|login|api/auth|_next/static|_next/image|icon.svg).*)"],
};
