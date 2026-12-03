"use client";

import { useSyncExternalStore } from "react";

import {
  applyTheme,
  DEFAULT_THEME,
  parseTheme,
  readStoredTheme,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  type ThemePrefs,
} from "@/lib";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DARK_QUERY);
  // Otra pestaña cambió el tema: aplicarlo aquí también.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    applyTheme(parseTheme(event.newValue));
    onChange();
  };
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  media.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", onChange);
  };
}

// Snapshot estable: mismo objeto mientras el JSON guardado no cambie.
let cachedRaw: string | null | undefined;
let cachedPrefs = DEFAULT_THEME;
function getPrefsSnapshot(): ThemePrefs {
  const raw = readStoredTheme();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedPrefs = parseTheme(raw);
  }
  return cachedPrefs;
}

export function useThemePrefs(): ThemePrefs {
  return useSyncExternalStore(subscribe, getPrefsSnapshot, () => DEFAULT_THEME);
}

/** `true` si el tema efectivo es oscuro (preferencia explícita o del sistema). */
export function useIsDark(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      const { mode } = getPrefsSnapshot();
      return mode === "dark" || (mode === "system" && window.matchMedia(DARK_QUERY).matches);
    },
    () => false,
  );
}
