"use client";

import type { ReactNode } from "react";

import { ACCENTS, cn, saveTheme, THEME_MODES, TONES, type Accent, type ThemeMode, type Tone } from "@/lib";

import { useThemePrefs } from "./use-theme";

const MODE_LABELS: Record<ThemeMode, string> = { system: "Sistema", light: "Claro", dark: "Oscuro" };
const ACCENT_LABELS: Record<Accent, string> = {
  indigo: "Índigo",
  violet: "Violeta",
  blue: "Azul",
  teal: "Verde azulado",
  pink: "Rosa",
  amber: "Ámbar",
};
const TONE_LABELS: Record<Tone, string> = { slate: "Pizarra", zinc: "Neutro", stone: "Cálido" };

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "size-4 shrink-0",
} as const;

const MODE_ICONS: Record<ThemeMode, ReactNode> = {
  system: (
    <svg {...iconProps}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  ),
  light: (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  dark: (
    <svg {...iconProps}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  ),
};

/** Selector compacto Sistema / Claro / Oscuro (menú de usuario). */
export function ThemeModeSwitch({ showLabels = false }: { showLabels?: boolean }) {
  const { mode } = useThemePrefs();
  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className="border-border bg-background flex rounded-lg border p-0.5 text-sm"
    >
      {THEME_MODES.map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          aria-label={showLabels ? undefined : MODE_LABELS[m]}
          title={MODE_LABELS[m]}
          onClick={() => saveTheme({ mode: m })}
          className={cn(
            "flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-1.5 transition",
            "focus-visible:outline-ring focus-visible:outline-2",
            mode === m ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground",
          )}
        >
          {MODE_ICONS[m]}
          {showLabels && <span>{MODE_LABELS[m]}</span>}
        </button>
      ))}
    </div>
  );
}

/** Panel completo de apariencia: modo, color de acento y tono base, con vista previa. */
export function ThemeSettings() {
  const prefs = useThemePrefs();

  return (
    <div className="flex flex-col gap-6">
      <Section title="Tema" hint="Sistema sigue la configuración de tu dispositivo.">
        <ThemeModeSwitch showLabels />
      </Section>

      <Section title="Color de acento" hint="Botones, enlaces activos y resaltados.">
        <div role="radiogroup" aria-label="Color de acento" className="flex flex-wrap gap-3">
          {ACCENTS.map((accent) => {
            const checked = prefs.accent === accent;
            return (
              <button
                key={accent}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={ACCENT_LABELS[accent]}
                title={ACCENT_LABELS[accent]}
                data-accent={accent}
                onClick={() => saveTheme({ accent })}
                className={cn(
                  "bg-primary grid size-9 place-items-center rounded-full transition",
                  "ring-offset-surface focus-visible:outline-ring ring-offset-2 focus-visible:outline-2 focus-visible:outline-offset-4",
                  checked ? "ring-primary ring-2" : "hover:scale-110",
                )}
              >
                {checked && (
                  <svg {...iconProps} className="text-primary-foreground size-4" strokeWidth={2.5}>
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Tono de fondo" hint="Neutros de fondo, tarjetas y texto.">
        <div role="radiogroup" aria-label="Tono de fondo" className="grid grid-cols-3 gap-3">
          {TONES.map((tone) => {
            const checked = prefs.tone === tone;
            return (
              <button
                key={tone}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => saveTheme({ tone })}
                className={cn(
                  "flex flex-col gap-2 rounded-(--radius-card) border p-2 text-left text-sm transition",
                  "focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                  checked ? "border-primary ring-primary ring-1" : "border-border hover:border-muted",
                )}
              >
                {/* Mini vista previa con el tono elegido y el acento actual. */}
                <span
                  aria-hidden
                  data-tone={tone}
                  data-accent={prefs.accent}
                  className="bg-background border-border flex h-14 flex-col gap-1.5 rounded-md border p-2"
                >
                  <span className="bg-surface border-border flex flex-1 items-center gap-1.5 rounded border px-1.5">
                    <span className="bg-primary size-2 rounded-full" />
                    <span className="bg-muted/40 h-1.5 flex-1 rounded-full" />
                  </span>
                  <span className="bg-foreground/70 h-1.5 w-2/3 rounded-full" />
                </span>
                <span className={cn("px-1", checked ? "font-medium" : "text-muted")}>
                  {TONE_LABELS[tone]}
                </span>
              </button>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-muted text-xs">{hint}</p>
      </div>
      {children}
    </section>
  );
}
