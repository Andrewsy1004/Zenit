"use client";

import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { useSyncExternalStore } from "react";

// Registro explícito: solo lo que usamos entra al bundle (Chart.js es tree-shakeable).
Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
);

// Paleta validada con el validador de dataviz (CVD ΔE ≥ 26 en ambos modos):
// ingresos = azul, gastos = naranja, ahorro negativo = rojo (diverging azul↔rojo).
// El naranja claro queda < 3:1 sobre blanco: por eso cada gráfico ofrece su tabla.
const PALETTES = {
  light: {
    surface: "#ffffff",
    text: "#0f172a",
    muted: "#64748b",
    grid: "#e2e8f0",
    baseline: "#94a3b8",
    income: "#257de0",
    expense: "#f47230",
    negative: "#dc3c3d",
    line: "#6a4ce2",
    lineFill: "rgba(106, 76, 226, 0.10)",
  },
  dark: {
    surface: "#0f172a",
    text: "#e2e8f0",
    muted: "#94a3b8",
    grid: "#1e293b",
    baseline: "#475569",
    income: "#338ced",
    expense: "#e76624",
    negative: "#eb6263",
    line: "#9887ef",
    lineFill: "rgba(152, 135, 239, 0.14)",
  },
} as const;

export type ChartPalette = (typeof PALETTES)[keyof typeof PALETTES];

const query = "(prefers-color-scheme: dark)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** Paleta según el tema del sistema; se actualiza en vivo al cambiarlo. */
export function useChartPalette(): ChartPalette {
  const dark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
  return dark ? PALETTES.dark : PALETTES.light;
}

let fontApplied = false;

/** Usa la fuente de la app (Geist) en los canvas. */
export function applyChartFont() {
  if (fontApplied || typeof document === "undefined") return;
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.font.size = 12;
  fontApplied = true;
}

/** Ejes y tooltips comunes: grilla tenue, sin eje vertical, tooltip con superficie de la app. */
export function baseOptions(p: ChartPalette) {
  applyChartFont();
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    color: p.muted,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: p.surface,
        titleColor: p.text,
        bodyColor: p.text,
        footerColor: p.muted,
        borderColor: p.grid,
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        boxPadding: 4,
        usePointStyle: true,
      },
    },
  } as const;
}
