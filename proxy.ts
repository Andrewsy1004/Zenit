import { NextResponse, type NextRequest } from "next/server";

import { isLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, matchAcceptLanguage } from "@/lib";

// Chequeo optimista: solo mira si existe la cookie de sesión de Auth.js.
// La autorización real ocurre en cada query y Server Action (lib/auth).
const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];
const PUBLIC_PATHS = new Set(["/", "/login"]);

/**
 * 1. Idioma: las URLs no llevan idioma (/habitos). El proxy lo saca de la cookie (o de
 *    Accept-Language la primera vez) y reescribe por dentro a /[lang]/habitos, así el idioma
 *    es un root param y las páginas pueden seguir siendo estáticas por idioma.
 * 2. Sesión: fuera de la landing y el login, sin cookie de sesión -> /login.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // /en/resumen (enlace con idioma explícito): guardar el idioma y quitarlo de la URL.
  const prefix = pathname.split("/")[1];
  if (isLocale(prefix)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(prefix.length + 1) || "/";
    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE, prefix, {
      path: "/",
      maxAge: LOCALE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
    return response;
  }

  if (!PUBLIC_PATHS.has(pathname) && !SESSION_COOKIES.some((name) => request.cookies.has(name))) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(url);
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : matchAcceptLanguage(request.headers.get("accept-language"));

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.rewrite(url);
  // Primera visita: fijar el idioma detectado para que las Server Actions usen el mismo.
  if (saved !== locale) {
    response.cookies.set(LOCALE_COOKIE, locale, {
      path: "/",
      maxAge: LOCALE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  // Todo excepto la API, internos de Next y archivos estáticos (con extensión).
  matcher: ["/((?!api/|_next/static|_next/image|.*\\.[\\w]+$).*)"],
};
