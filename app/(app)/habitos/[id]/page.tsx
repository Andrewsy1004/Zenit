import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";

import { EmptyState, Skeleton } from "@/components/ui";
import { HabitDetail } from "@/features/habits";
import { getHabit } from "@/features/habits/server";
import { t, toIsoDate } from "@/lib";

// Sin generateStaticParams: el id es dato de runtime y se lee dentro de Suspense.
export default function HabitPage({ params }: PageProps<"/habitos/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      {params.then(({ id }) => (
        <Habit id={id} />
      ))}
    </Suspense>
  );
}

async function Habit({ id }: { id: string }) {
  await io();
  const today = toIsoDate(new Date());
  const habit = await getHabit(id);

  if (!habit) {
    return (
      <EmptyState
        title={t.habits.notFound}
        action={
          <Link href="/habitos" className="text-primary text-sm hover:underline">
            {t.habits.back}
          </Link>
        }
      />
    );
  }

  return <HabitDetail habit={habit} today={today} />;
}
