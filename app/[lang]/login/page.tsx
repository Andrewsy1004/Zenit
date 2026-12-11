import { Suspense } from "react";

import { signIn } from "@/auth";
import { getT } from "@/lib/server";

import { GoogleButton } from "./google-button";

/** Solo acepta rutas internas para evitar open redirects. */
function safeCallback(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/resumen";
}

function Logo() {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className="size-14 drop-shadow-lg">
      <defs>
        <linearGradient id="lg-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e1b4b" />
          <stop offset="1" stopColor="#070a17" />
        </linearGradient>
        <radialGradient id="lg-sun" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="0.55" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#f97316" />
        </radialGradient>
        <linearGradient id="lg-arc" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#lg-bg)" />
      <circle cx="32" cy="22" r="13" fill="#fbbf24" opacity="0.18" />
      <circle cx="32" cy="22" r="8.5" fill="url(#lg-sun)" />
      <path
        d="M9 51 Q32 31 55 51"
        fill="none"
        stroke="url(#lg-arc)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default async function LoginPage({ searchParams }: PageProps<"/[lang]/login">) {
  const t = await getT();
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12">
      <div
        aria-hidden
        className="bg-primary/15 pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full blur-3xl"
      />
      <section className="rounded-card border-border bg-surface shadow-primary/5 relative w-full max-w-sm border p-8 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">{t.auth.welcome}</h1>
          <p className="text-primary mt-1 text-sm font-medium">{t.app.tagline}</p>
          <p className="text-muted mt-3 text-sm">{t.auth.subtitle}</p>
        </div>
        <Suspense>
          <LoginForms searchParams={searchParams} />
        </Suspense>
        <p className="text-muted mt-6 text-center text-xs">{t.auth.privacy}</p>
      </section>
    </main>
  );
}

async function LoginForms({ searchParams }: Pick<PageProps<"/[lang]/login">, "searchParams">) {
  const [params, t] = await Promise.all([searchParams, getT()]);
  const redirectTo = safeCallback(params.callbackUrl);
  const error = typeof params.error === "string" ? params.error : null;

  async function google() {
    "use server";
    await signIn("google", { redirectTo });
  }

  return (
    <div className="mt-8 flex flex-col gap-4">
      {error && (
        <p role="alert" className="border-danger/30 bg-danger/10 text-danger rounded-lg border p-3 text-sm">
          {error === "AccessDenied" ? t.auth.accessDenied : t.auth.error}
        </p>
      )}
      <form action={google}>
        <GoogleButton label={t.auth.google} pendingLabel={t.auth.googlePending} />
      </form>
    </div>
  );
}
