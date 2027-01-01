import { cn } from "@/lib";

/** Marca de Zenit: el sol en el punto más alto sobre el horizonte. Mismo dibujo que app/icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-7", className)}>
      <defs>
        <linearGradient id="zenit-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e1b4b" />
          <stop offset="1" stopColor="#070a17" />
        </linearGradient>
        <radialGradient id="zenit-sun" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="0.55" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#f97316" />
        </radialGradient>
        <linearGradient id="zenit-arc" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#zenit-bg)" />
      <circle cx="32" cy="22" r="13" fill="#fbbf24" opacity="0.18" />
      <circle cx="32" cy="22" r="8.5" fill="url(#zenit-sun)" />
      <path
        d="M9 51 Q32 31 55 51"
        fill="none"
        stroke="url(#zenit-arc)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
  labelClassName,
}: {
  className?: string;
  markClassName?: string;
  labelClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark className={markClassName} />
      <span className={labelClassName}>Zenit</span>
    </span>
  );
}
