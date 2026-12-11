import { io } from "next/cache";
import { Suspense } from "react";

import { Card, CardTitle, Skeleton } from "@/components/ui";
import { GoalForm, GoalsBoard } from "@/features/goals";
import { getGoals } from "@/features/goals/server";
import { toIsoDate } from "@/lib";
import { getT } from "@/lib/server";

export default async function GoalsPage() {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.goals.title}</h1>
        <p className="text-muted mt-1 text-sm">{t.goals.subtitle}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Goals />
      </Suspense>
    </div>
  );
}

async function Goals() {
  // Cache Components: la fecha de hoy (progreso, días restantes) se lee por request.
  await io();
  const today = toIsoDate(new Date());
  const [goals, t] = await Promise.all([getGoals(), getT()]);

  return (
    <>
      <details className="group" open={goals.length === 0 || undefined}>
        <summary className="list-none [&::-webkit-details-marker]:hidden">
          <span className="bg-primary text-primary-foreground focus-visible:outline-ring inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-medium transition group-open:hidden hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2">
            + {t.goals.new}
          </span>
        </summary>
        <Card>
          <CardTitle className="mb-4">{t.goals.new}</CardTitle>
          <GoalForm today={today} />
        </Card>
      </details>
      <GoalsBoard goals={goals} today={today} />
    </>
  );
}
