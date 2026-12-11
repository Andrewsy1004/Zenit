import { Suspense } from "react";

import { ThemeSettings } from "@/components/theme";
import { Avatar, Card, Skeleton } from "@/components/ui";
import { getProfile } from "@/features/profile/server";
import { formatDate } from "@/lib";
import { getIntlLocale, getT } from "@/lib/server";

export default async function ProfilePage() {
  const t = await getT();
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.profile.title}</h1>
        <p className="text-muted mt-1 text-sm">{t.profile.subtitle}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Profile />
      </Suspense>
      <Card id="apariencia" className="scroll-mt-20">
        <h2 className="mb-1 text-lg font-semibold">{t.profile.appearance}</h2>
        <p className="text-muted mb-5 text-sm">{t.profile.appearanceHint}</p>
        <ThemeSettings />
      </Card>
    </div>
  );
}

async function Profile() {
  const [p, t, intl] = await Promise.all([getProfile(), getT(), getIntlLocale()]);
  const rows = [
    { label: t.profile.name, value: p.name ?? t.profile.notAvailable },
    { label: t.profile.email, value: p.email ?? t.profile.notAvailable },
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
    <>
      <Card className="flex items-center gap-5">
        <Avatar name={p.name} email={p.email} image={p.image} size={80} />
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold">{p.name ?? p.email}</p>
          {p.name && <p className="text-muted truncate text-sm">{p.email}</p>}
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <p className="text-muted text-sm">{t.profile.transactions}</p>
          <p className="mt-1 text-2xl font-semibold">{p.transactionCount}</p>
        </Card>
        <Card>
          <p className="text-muted text-sm">{t.profile.categories}</p>
          <p className="mt-1 text-2xl font-semibold">{p.categoryCount}</p>
        </Card>
      </div>
      <Card>
        <dl className="divide-border divide-y text-sm">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
            >
              <dt className="text-muted">{row.label}</dt>
              <dd className="truncate font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
