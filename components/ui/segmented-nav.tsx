import Link from "next/link";

import { cn } from "@/lib";

/** Opciones excluyentes como enlaces: la elegida vive en la URL. */
export function SegmentedNav({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; active: boolean }[];
}) {
  return (
    <nav
      aria-label={label}
      className="border-border bg-surface flex rounded-lg border p-0.5 text-sm sm:inline-flex"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "flex-1 rounded-md px-3 py-2 text-center whitespace-nowrap transition sm:flex-none sm:py-1.5",
            item.active ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
