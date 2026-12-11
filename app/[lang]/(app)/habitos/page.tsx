import { io } from "next/cache";
import { Suspense } from "react";

import { Card, CardTitle, Skeleton } from "@/components/ui";
import { HabitForm, TodayBoard } from "@/features/habits";
import { getHabits } from "@/features/habits/server";
import { formatDate, toIsoDate } from "@/lib";
import { getIntlLocale, getT } from "@/lib/server";

export default async function HabitsPage() {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.habits.title}</h1>
        <p className="text-muted mt-1 text-sm">{t.habits.subtitle}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Habits />
      </Suspense>
    </div>
  );
}

async function Habits() {
  // Cache Components: "hoy" (registro del día, rachas) se lee por request.
  await io();
  const today = toIsoDate(new Date());
  const [habits, t, intl] = await Promise.all([getHabits(), getT(), getIntlLocale()]);

  return (
    <>
      <details className="group" open={habits.length === 0 || undefined}>
        <summary className="list-none [&::-webkit-details-marker]:hidden">
          <span className="bg-primary text-primary-foreground focus-visible:outline-ring inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-medium transition group-open:hidden hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2">
            + {t.habits.new}
          </span>
        </summary>
        <Card>
          <CardTitle className="mb-4">{t.habits.new}</CardTitle>
          <HabitForm />
        </Card>
      </details>
      <h2 className="text-muted text-sm font-medium">{t.habits.todayTitle(formatDate(today, intl))}</h2>
      <TodayBoard habits={habits} today={today} />
    </>
  );
}
