import { Suspense } from "react";

import { LanguageSelect } from "@/components/i18n";
import { ThemeSettings } from "@/components/theme";
import { Card, CardTitle, Skeleton } from "@/components/ui";
import { ProfileCard } from "@/features/profile";
import { getProfile } from "@/features/profile/server";
import { getIntlLocale, getT } from "@/lib/server";

export default async function ProfilePage() {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.profile.title}</h1>
        <p className="text-muted mt-1 text-sm">{t.profile.subtitle}</p>
      </div>
      {/* Escritorio: cuenta a la izquierda, ajustes a la derecha. Móvil: una columna. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Suspense fallback={<Skeleton className="h-96" />}>
          <Profile />
        </Suspense>
        <div className="flex flex-col gap-6">
          <Card id="idioma" className="scroll-mt-20">
            <CardTitle>{t.nav.language}</CardTitle>
            <p className="text-muted mt-1 mb-4 text-sm">{t.profile.languageHint}</p>
            <LanguageSelect variant="full" />
          </Card>
          <Card id="apariencia" className="scroll-mt-20">
            <CardTitle>{t.profile.appearance}</CardTitle>
            <p className="text-muted mt-1 mb-5 text-sm">{t.profile.appearanceHint}</p>
            <ThemeSettings />
          </Card>
        </div>
      </div>
    </div>
  );
}

async function Profile() {
  const [profile, t, intl] = await Promise.all([getProfile(), getT(), getIntlLocale()]);
  return <ProfileCard profile={profile} t={t} intl={intl} />;
}
