import { io } from "next/cache";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui";
import { HabitCharts } from "@/features/habits";
import { getHabits } from "@/features/habits/server";
import { toIsoDate } from "@/lib";
import { getT } from "@/lib/server";

export default async function HabitStatsPage() {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.habits.statsTitle}</h1>
        <p className="text-muted mt-1 text-sm">{t.habits.statsSubtitle}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Stats />
      </Suspense>
    </div>
  );
}

async function Stats() {
  await io();
  const today = toIsoDate(new Date());
  const habits = await getHabits();
  return <HabitCharts habits={habits.filter((h) => !h.archived)} today={today} />;
}
