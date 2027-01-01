import Link from "next/link";

import { Avatar, Card } from "@/components/ui";
import { type Dictionary, formatDate } from "@/lib";

import type { ProfileDTO } from "../types";

type Props = { profile: ProfileDTO; t: Dictionary; intl: string };

/** Resumen de la cuenta: identidad, totales (con acceso a cada sección) y datos del registro. */
export function ProfileCard({ profile: p, t, intl }: Props) {
  const stats = [
    { href: "/movimientos", label: t.profile.transactions, value: p.transactionCount },
    { href: "/categorias", label: t.profile.categories, value: p.categoryCount },
  ];
  const rows = [
    { label: t.profile.currency, value: p.currency },
    { label: t.profile.memberSince, value: formatDate(p.createdAt.slice(0, 10), intl) },
    {
      label: t.profile.provider,
      value:
        p.providers.map((x) => (x === "google" ? t.profile.providerGoogle : x)).join(", ") ||
        t.profile.notAvailable,
    },
  ];

  return (
    <Card className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <Avatar name={p.name} email={p.email} image={p.image} size={80} />
        <div className="w-full min-w-0">
          <p className="text-lg font-semibold break-words">{p.name ?? p.email}</p>
          {p.name && <p className="text-muted text-sm break-words">{p.email}</p>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <Link
            key={stat.href}
            href={stat.href}
            className="bg-background border-border hover:border-muted focus-visible:outline-ring rounded-lg border p-3 transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span className="text-muted block text-xs">{stat.label}</span>
            <span className="mt-1 block text-2xl font-semibold tabular-nums">{stat.value}</span>
          </Link>
        ))}
      </div>
      <dl className="divide-border border-border divide-y border-t text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 py-3 last:pb-0">
            <dt className="text-muted">{row.label}</dt>
            <dd className="truncate font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
