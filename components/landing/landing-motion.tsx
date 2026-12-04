"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Animaciones GSAP de la landing. Envuelve contenido renderizado en el servidor y lo anima
 * a partir de atributos data-*:
 *  - data-hero-intro: entrada escalonada del hero al cargar (oculto por CSS hasta que GSAP lo muestra).
 *  - data-hero-content: se desvanece y sube al hacer scroll fuera del hero.
 *  - data-reveal: aparece al entrar en pantalla.
 *  - data-reveal-card: tarjetas que entran en lote, escalonadas.
 *  - data-step / data-step-line: pasos con línea superior que se dibuja.
 *  - data-cta: tarjeta final que crece y enciende su brillo.
 * Con prefers-reduced-motion todo se muestra sin animar.
 */
export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // ---------- Hero: entrada ----------
        gsap
          .timeline({ defaults: { ease: "power3.out", duration: 0.9 } })
          .fromTo(
            "[data-hero-intro]",
            { autoAlpha: 0, y: 28, filter: "blur(8px)" },
            { autoAlpha: 1, y: 0, filter: "blur(0px)", stagger: 0.12, clearProps: "filter" },
            0.15,
          );

        // ---------- Hero: parallax de salida ----------
        gsap.to("[data-hero-content]", {
          yPercent: -18,
          autoAlpha: 0.2,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-hero]",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        // ---------- Títulos y bloques sueltos ----------
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, {
            autoAlpha: 0,
            y: 32,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
          });
        });

        // ---------- Tarjetas de funciones ----------
        gsap.set("[data-reveal-card]", { autoAlpha: 0, y: 40, scale: 0.97 });
        ScrollTrigger.batch("[data-reveal-card]", {
          start: "top 88%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.8,
              ease: "power3.out",
              stagger: 0.12,
            }),
        });

        // ---------- Pasos: la línea se dibuja y luego aparece el texto ----------
        gsap.utils.toArray<HTMLElement>("[data-step]").forEach((step, i) => {
          const line = step.querySelector("[data-step-line]");
          const tl = gsap.timeline({
            scrollTrigger: { trigger: step, start: "top 85%", once: true },
            delay: i * 0.15,
          });
          if (line)
            tl.from(line, { scaleX: 0, transformOrigin: "left center", duration: 0.8, ease: "power2.inOut" });
          tl.from(
            step.querySelectorAll(":scope > :not([data-step-line])"),
            { autoAlpha: 0, y: 16, duration: 0.6, stagger: 0.08, ease: "power2.out" },
            "-=0.4",
          );
        });

        // ---------- CTA final ----------
        gsap
          .timeline({ scrollTrigger: { trigger: "[data-cta]", start: "top 80%", once: true } })
          .from("[data-cta]", { autoAlpha: 0, y: 40, scale: 0.94, duration: 1, ease: "expo.out" })
          .from("[data-cta-glow]", { autoAlpha: 0, scale: 0.4, duration: 1.4, ease: "power2.out" }, "<0.1");
      });

      // Sin animaciones: asegurar que el hero (oculto por CSS) quede visible.
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set("[data-hero-intro]", { autoAlpha: 1 });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="contents">
      {children}
    </div>
  );
}
