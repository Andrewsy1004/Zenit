"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Logo } from "@/components/brand";
import { LanguageSelect } from "@/components/i18n";
import { useT } from "@/lib";

// Cerca del inicio la barra siempre se ve; más abajo se oculta al bajar y reaparece al subir.
const TOP_ZONE = 80;
const SOLID_AFTER = 16;
const DELTA = 4;

export function SiteNav() {
  const t = useT();
  const l = t.landing;
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastY = useRef(0);
  const ticking = useRef(false);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const y = window.scrollY;
      // Progreso de lectura: se escribe directo en el DOM para no re-renderizar en cada frame.
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
      if (progressRef.current) progressRef.current.style.clipPath = `inset(-6px ${100 - pct}% -6px 0)`;
      setScrolled(y > SOLID_AFTER);
      if (y < TOP_ZONE) {
        setHidden(false);
      } else if (y > lastY.current + DELTA) {
        setHidden(true);
      } else if (y < lastY.current - DELTA) {
        setHidden(false);
      }
      if (Math.abs(y - lastY.current) > DELTA || y < TOP_ZONE) lastY.current = y;
      ticking.current = false;
    };

    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(update);
    };

    lastY.current = window.scrollY;
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      {/* Barra de progreso: siempre visible. Va pegada al borde inferior del nav y sube al tope cuando el nav se oculta.
        El degradado ocupa todo el ancho y se revela con clip-path: ámbar (sol) al inicio, cian (órbitas) al final. */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-x-0 top-0 z-40 h-0.5 transition-[translate] duration-300 ease-out motion-reduce:transition-none ${
          hidden ? "translate-y-0" : "translate-y-16"
        }`}
      >
        <div ref={progressRef} className="relative h-full" style={{ clipPath: "inset(-6px 100% -6px 0)" }}>
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#fbbf24,#fb923c_45%,#a5b4fc_75%,#22d3ee)] opacity-70 blur-[4px]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#fbbf24,#fb923c_45%,#a5b4fc_75%,#22d3ee)]" />
        </div>
      </div>
      <header
        onFocusCapture={() => setHidden(false)}
        className={`fixed inset-x-0 top-0 z-30 transition-[translate,background-color,box-shadow] duration-300 ease-out motion-reduce:transition-none ${
          hidden ? "-translate-y-full shadow-none!" : "translate-y-0"
        } ${
          scrolled
            ? "bg-gradient-to-r from-[#1e1b4b]/80 via-[#312e81]/70 to-[#1e1b4b]/80 shadow-[0_8px_30px_-12px_rgba(99,102,241,0.6)] backdrop-blur-md"
            : "bg-transparent"
        }`}
      >
        <nav
          aria-label={t.nav.main}
          className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6"
        >
          <Link href="/" aria-label={t.nav.home}>
            <Logo className="text-lg" />
          </Link>
          <div className="flex items-center gap-6">
            <a
              href="#funciones"
              className="hidden text-sm text-slate-300 transition hover:text-white sm:inline"
            >
              {l.navFeatures}
            </a>
            <a
              href="#habitos"
              className="hidden text-sm text-slate-300 transition hover:text-white sm:inline"
            >
              {l.navHabits}
            </a>
            <a
              href="#como-funciona"
              className="hidden text-sm text-slate-300 transition hover:text-white sm:inline"
            >
              {l.navHowItWorks}
            </a>
            <LanguageSelect variant="landing" />
            <Link
              href="/resumen"
              className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm font-medium backdrop-blur transition hover:bg-white/10"
            >
              {l.enter}
            </Link>
          </div>
        </nav>
      </header>
    </>
  );
}
