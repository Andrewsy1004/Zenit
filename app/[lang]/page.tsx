import Link from "next/link";
import { Fragment, type ReactNode } from "react";

import { Logo } from "@/components/brand";
import { HeroScene, LandingMotion, SiteNav } from "@/components/landing";
import { getT } from "@/lib/server";

// Íconos de línea simples para las tarjetas (mismo trazo, sin librería).
const ICONS: ReactNode[] = [
  <path key="a" d="M12 5v14M5 12h14" />,
  <Fragment key="b">
    <rect x="3" y="4" width="7" height="7" rx="1.5" />
    <rect x="14" y="4" width="7" height="7" rx="1.5" />
    <rect x="3" y="15" width="18" height="5" rx="1.5" />
  </Fragment>,
  <path key="c" d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  <Fragment key="d">
    <circle cx="12" cy="9" r="4" />
    <path d="M3 20c2.5-3.5 5.5-5 9-5s6.5 1.5 9 5" />
  </Fragment>,
  <Fragment key="e">
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1" />
  </Fragment>,
  <Fragment key="f">
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
    <path d="M14 3v5h5M12 12v6m0 0-2.5-2.5M12 18l2.5-2.5" />
  </Fragment>,
];

// Calendario de ejemplo (12 semanas x 7 días) para la vista previa de Hábitos: 0 = sin registro.
const MOCK_CALENDAR = Array.from({ length: 12 * 7 }, (_, i) => {
  const v = (i * 37 + (i % 5) * 11) % 10;
  return i > 72 ? 0.35 + (v % 4) * 0.2 : v < 3 ? 0 : 0.3 + (v / 10) * 0.7;
});

export default async function LandingPage() {
  const l = (await getT()).landing;
  return (
    <div className="relative flex flex-1 flex-col bg-[#05070f] text-slate-100">
      <SiteNav />

      <LandingMotion>
        {/* Sin JS el hero queda oculto por CSS (ver globals.css): mostrarlo. */}
        <noscript>
          <style>{"[data-hero-intro]{visibility:visible!important}"}</style>
        </noscript>

        {/* ---------- Hero con Three.js ---------- */}
        <section data-hero className="relative isolate flex min-h-[100svh] items-center overflow-hidden">
          {/* Fondo de respaldo (sin WebGL o mientras carga el chunk de Three.js). */}
          <div
            aria-hidden
            className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_50%_20%,rgba(251,146,60,0.25),transparent_45%),radial-gradient(ellipse_at_50%_90%,rgba(79,70,229,0.35),transparent_60%)] lg:bg-[radial-gradient(ellipse_at_65%_38%,rgba(251,146,60,0.22),transparent_40%),radial-gradient(ellipse_at_50%_90%,rgba(79,70,229,0.35),transparent_60%)]"
          />
          <HeroScene className="absolute inset-0 -z-10" />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-t from-[#05070f] to-transparent"
          />

          <div data-hero-content className="mx-auto w-full max-w-6xl px-4 pt-24 pb-32 sm:px-6">
            <div className="max-w-2xl">
              <p
                data-hero-intro
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 backdrop-blur"
              >
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-amber-400 shadow-[0_0_12px_2px_rgba(251,191,36,0.8)]"
                />
                {l.eyebrow}
              </p>
              <h1
                data-hero-intro
                className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
              >
                {l.title}{" "}
                <span className="bg-gradient-to-r from-amber-200 via-orange-300 to-cyan-300 bg-clip-text text-transparent">
                  {l.titleAccent}
                </span>
              </h1>
              <p data-hero-intro className="mt-5 max-w-xl text-base text-pretty text-slate-300 sm:text-lg">
                {l.subtitle}
              </p>
              <div data-hero-intro className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/resumen"
                  className="rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_40px_-8px_rgba(251,146,60,0.9)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  {l.ctaPrimary}
                </Link>
                <a
                  href="#como-funciona"
                  className="rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium backdrop-blur transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {l.ctaSecondary}
                </a>
              </div>
            </div>
          </div>

          <a
            href="#funciones"
            className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-slate-400 sm:flex"
          >
            {l.scrollHint}
            <span
              aria-hidden
              className="h-8 w-px animate-pulse bg-gradient-to-b from-slate-400 to-transparent"
            />
          </a>
        </section>

        {/* ---------- Funciones ---------- */}
        <section id="funciones" className="relative mx-auto w-full max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6">
          <div data-reveal className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {l.featuresTitle}
            </h2>
            <p className="mt-3 text-slate-400">{l.featuresSubtitle}</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {l.features.map((feature, i) => (
              <article
                key={feature.title}
                data-reveal-card
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-white/20 hover:bg-white/[0.05]"
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-24 -right-24 size-48 rounded-full bg-orange-400/10 blur-3xl transition group-hover:bg-orange-400/20"
                />
                <span className="inline-flex size-10 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-indigo-500/30 to-cyan-400/10 text-cyan-200">
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {ICONS[i]}
                  </svg>
                </span>
                <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{feature.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- Hábitos ---------- */}
        <section id="habitos" className="relative mx-auto w-full max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div data-reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/5 px-3 py-1 text-xs text-cyan-200">
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-cyan-300 shadow-[0_0_12px_2px_rgba(103,232,249,0.7)]"
                />
                {l.habitsEyebrow}
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                {l.habitsTitle}
              </h2>
              <p className="mt-3 text-slate-400">{l.habitsSubtitle}</p>
              <ul className="mt-8 flex flex-col gap-5">
                {l.habitsPoints.map((point) => (
                  <li key={point.title} className="flex gap-3">
                    <span
                      aria-hidden
                      className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-300/10 text-cyan-200"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="size-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 12 5 5 9-10" />
                      </svg>
                    </span>
                    <div>
                      <h3 className="font-semibold">{point.title}</h3>
                      <p className="mt-1 text-sm text-slate-400">{point.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Vista previa decorativa (no interactiva) de la sección Hábitos. */}
            <div data-reveal-card aria-hidden className="relative">
              <div className="pointer-events-none absolute -inset-8 rounded-full bg-cyan-400/10 blur-3xl" />
              <div className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_30px_80px_-30px_rgba(34,211,238,0.35)] backdrop-blur">
                <div className="flex items-start gap-3">
                  <span className="mt-1.5 size-3 shrink-0 rounded-full bg-teal-400" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{l.habitsMock.habit}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{l.habitsMock.streak}</p>
                  </div>
                  <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
                    {l.habitsMock.done}
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-300">{l.habitsMock.comment}</p>
                <div className="mt-5 border-t border-white/10 pt-4">
                  <p className="text-xs text-slate-400">{l.habitsMock.calendar}</p>
                  <div className="mt-3 grid grid-flow-col grid-cols-12 grid-rows-7 gap-1">
                    {MOCK_CALENDAR.map((opacity, i) => (
                      <span key={i} className="relative aspect-square rounded-sm border border-white/10">
                        <span className="absolute inset-0 rounded-[1px] bg-teal-400" style={{ opacity }} />
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Cómo funciona ---------- */}
        <section
          id="como-funciona"
          className="relative mx-auto w-full max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6"
        >
          <h2 data-reveal className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {l.stepsTitle}
          </h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {l.steps.map((step, i) => (
              <li key={step.title} data-step className="relative pt-6">
                <span data-step-line aria-hidden className="absolute inset-x-0 top-0 h-px bg-white/10" />
                <span className="font-mono text-sm text-amber-300">0{i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- CTA final ---------- */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">
          <div
            data-cta
            className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-600/30 via-slate-900 to-orange-500/20 px-6 py-16 text-center sm:px-12"
          >
            <div
              aria-hidden
              data-cta-glow
              className="pointer-events-none absolute -top-32 left-1/2 size-72 -translate-x-1/2 rounded-full bg-amber-300/30 blur-3xl"
            />
            <h2 className="relative text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {l.finalTitle}
            </h2>
            <p className="relative mt-3 text-slate-300">{l.finalBody}</p>
            <Link
              href="/resumen"
              className="relative mt-8 inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {l.ctaPrimary}
            </Link>
          </div>
        </section>

        <footer className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500 sm:px-6">
            <Logo className="text-slate-300" markClassName="size-6" />
            <p>{l.footer}</p>
          </div>
        </footer>
      </LandingMotion>
    </div>
  );
}
