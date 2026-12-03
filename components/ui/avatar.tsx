import Image from "next/image";

import { cn } from "@/lib";

function initials(name: string | null, email: string | null): string {
  const source = (name ?? email ?? "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

type AvatarProps = {
  name: string | null;
  email: string | null;
  image: string | null;
  /** Lado en px. */
  size?: number;
  className?: string;
};

/** Foto de perfil con respaldo a iniciales si no hay imagen. */
export function Avatar({ name, email, image, size = 32, className }: AvatarProps) {
  if (image) {
    return (
      <Image
        src={image}
        alt={name ?? email ?? ""}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className={cn("ring-surface shrink-0 rounded-full object-cover ring-2", className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={cn(
        "bg-primary/15 text-primary inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        className,
      )}
    >
      {initials(name, email)}
    </span>
  );
}
