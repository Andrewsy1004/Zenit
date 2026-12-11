import type { Locale } from "@/lib";
import { cn } from "@/lib";

// Banderas en SVG (los emoji de bandera no se ven en Windows). Cada idioma usa el país de su
// formato regional (INTL_LOCALES): es-CO -> Colombia, en-US -> Estados Unidos, de-DE -> Alemania.

function Colombia() {
  return (
    <>
      <rect width="30" height="20" fill="#FCD116" />
      <rect y="10" width="30" height="5" fill="#003893" />
      <rect y="15" width="30" height="5" fill="#CE1126" />
    </>
  );
}

function UnitedStates() {
  return (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} y={(i * 2 * 20) / 13} width="30" height={20 / 13} fill="#B22234" />
      ))}
      <rect width="13" height={(20 * 7) / 13} fill="#3C3B6E" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={1.6 + (i % 4) * 3.2} cy={1.5 + Math.floor(i / 4) * 3.3} r="0.55" fill="#FFFFFF" />
      ))}
    </>
  );
}

function Germany() {
  return (
    <>
      <rect width="30" height="20" fill="#000000" />
      <rect y="6.67" width="30" height="6.67" fill="#DD0000" />
      <rect y="13.33" width="30" height="6.67" fill="#FFCE00" />
    </>
  );
}

const FLAGS: Record<Locale, () => React.ReactElement> = {
  es: Colombia,
  en: UnitedStates,
  de: Germany,
};

/** Bandera decorativa del idioma (aria-hidden: el nombre del idioma va en el texto o aria-label). */
export function Flag({ locale, className }: { locale: Locale; className?: string }) {
  const Shape = FLAGS[locale];
  return (
    <svg
      aria-hidden
      viewBox="0 0 30 20"
      className={cn(
        "h-3.5 w-[1.3125rem] shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/15",
        className,
      )}
    >
      <Shape />
    </svg>
  );
}
