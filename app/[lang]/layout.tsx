import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { I18nProvider, LOCALES, themeInitScript } from "@/lib";
import { getLocale, getT } from "@/lib/server";

import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Un shell estático por idioma. proxy.ts reescribe cada URL a /[lang]/... según la cookie.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t.app.name,
    description: t.app.tagline,
    icons: { icon: "/icon.svg" },
  };
}

// viewportFit "cover" habilita env(safe-area-inset-*) para la barra inferior en iOS.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    // suppressHydrationWarning: el script de tema agrega data-* a <html> antes de hidratar.
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      {/* Extensiones del navegador (ej. ColorZilla) inyectan atributos en <body> antes de hidratar. */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
