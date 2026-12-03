/**
 * Preferencias de apariencia (modo, acento, tono base).
 * Viven en localStorage y se aplican como atributos `data-*` en <html>;
 * los tokens de `globals.css` reaccionan a ellos. Un script inline en el
 * layout raíz las aplica antes del primer pintado para evitar parpadeo.
 * Los hooks de React están en components/theme (client-only).
 */

export const THEME_MODES = ["system", "light", "dark"] as const;
export const ACCENTS = ["indigo", "violet", "blue", "teal", "pink", "amber"] as const;
export const TONES = ["slate", "zinc", "stone"] as const;

export type ThemeMode = (typeof THEME_MODES)[number];
export type Accent = (typeof ACCENTS)[number];
export type Tone = (typeof TONES)[number];
export type ThemePrefs = { mode: ThemeMode; accent: Accent; tone: Tone };

export const DEFAULT_THEME: ThemePrefs = { mode: "system", accent: "indigo", tone: "slate" };

export const THEME_STORAGE_KEY = "zenit-theme";
export const THEME_CHANGE_EVENT = "zenit-theme-change";

export function parseTheme(raw: string | null): ThemePrefs {
  if (!raw) return DEFAULT_THEME;
  try {
    const value = JSON.parse(raw) as Partial<ThemePrefs>;
    return {
      mode: THEME_MODES.includes(value.mode as ThemeMode) ? (value.mode as ThemeMode) : DEFAULT_THEME.mode,
      accent: ACCENTS.includes(value.accent as Accent) ? (value.accent as Accent) : DEFAULT_THEME.accent,
      tone: TONES.includes(value.tone as Tone) ? (value.tone as Tone) : DEFAULT_THEME.tone,
    };
  } catch {
    return DEFAULT_THEME;
  }
}

/** JSON guardado (o null). Solo en el navegador. */
export function readStoredTheme(): string | null {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function applyTheme(prefs: ThemePrefs) {
  const root = document.documentElement;
  if (prefs.mode === "system") root.removeAttribute("data-theme");
  else root.dataset.theme = prefs.mode;
  root.dataset.accent = prefs.accent;
  root.dataset.tone = prefs.tone;
}

/** Guarda, aplica y avisa a los suscriptores. Solo en el navegador. */
export function saveTheme(next: Partial<ThemePrefs>) {
  const prefs = { ...parseTheme(readStoredTheme()), ...next };
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Modo privado / storage bloqueado: se aplica solo en esta sesión.
  }
  applyTheme(prefs);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

/** Script inline (antes de hidratar) que aplica las preferencias guardadas. */
export const themeInitScript = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})||"{}");var r=document.documentElement;if(p.mode==="light"||p.mode==="dark")r.dataset.theme=p.mode;if(${JSON.stringify(
  ACCENTS,
)}.indexOf(p.accent)>-1)r.dataset.accent=p.accent;if(${JSON.stringify(TONES)}.indexOf(p.tone)>-1)r.dataset.tone=p.tone;}catch(e){}})();`;
