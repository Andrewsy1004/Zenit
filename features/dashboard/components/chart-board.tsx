"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId, useState, useSyncExternalStore, type ReactNode } from "react";

import { Button } from "@/components/ui";
import { cn, useT } from "@/lib";

import {
  CHART_ORDER_STORAGE_KEY,
  DEFAULT_CHART_ORDER,
  moveChart,
  parseChartOrder,
  type ChartId,
} from "../layout";

export type BoardItem = {
  id: ChartId;
  /** Título accesible del gráfico (para el asa de arrastre). */
  title: string;
  /** Ocupa las dos columnas en pantallas grandes. */
  wide?: boolean;
  node: ReactNode;
};

const ORDER_CHANGE_EVENT = "zenit-dashboard-order-change";

function readStoredOrder(): string | null {
  try {
    return localStorage.getItem(CHART_ORDER_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveOrder(order: ChartId[] | null) {
  try {
    if (order) localStorage.setItem(CHART_ORDER_STORAGE_KEY, JSON.stringify(order));
    else localStorage.removeItem(CHART_ORDER_STORAGE_KEY);
  } catch {
    // Storage bloqueado: el orden no se guarda.
  }
  window.dispatchEvent(new Event(ORDER_CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CHART_ORDER_STORAGE_KEY) onChange();
  };
  window.addEventListener(ORDER_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(ORDER_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

// Snapshot estable: mismo arreglo mientras el JSON guardado no cambie.
let cachedRaw: string | null | undefined;
let cachedOrder: ChartId[] = [...DEFAULT_CHART_ORDER];
function getOrderSnapshot(): ChartId[] {
  const raw = readStoredOrder();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedOrder = parseChartOrder(raw);
  }
  return cachedOrder;
}
const serverOrder = [...DEFAULT_CHART_ORDER];

/** Gráficos del resumen en una grilla que la persona puede reordenar (se guarda en este navegador). */
export function ChartBoard({ items }: { items: BoardItem[] }) {
  const t = useT();
  const dndId = useId();
  const [editing, setEditing] = useState(false);
  const order = useSyncExternalStore(subscribe, getOrderSnapshot, () => serverOrder);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = new Map(items.map((item) => [item.id, item]));
  const visible = order.flatMap((id) => byId.get(id) ?? []);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    saveOrder(moveChart(order, active.id as ChartId, over.id as ChartId));
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {editing && <p className="text-muted mr-auto text-xs">{t.dashboard.arrange.hint}</p>}
        {editing && (
          <Button variant="ghost" size="sm" onClick={() => saveOrder(null)}>
            {t.dashboard.arrange.reset}
          </Button>
        )}
        <Button
          variant={editing ? "primary" : "secondary"}
          size="sm"
          aria-pressed={editing}
          onClick={() => setEditing((value) => !value)}
        >
          {editing ? t.dashboard.arrange.done : t.dashboard.arrange.start}
        </Button>
      </div>
      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={visible.map((item) => item.id)} strategy={rectSortingStrategy}>
          <div className="grid gap-4 lg:grid-cols-2">
            {visible.map((item) => (
              <SortableChart key={item.id} item={item} editing={editing} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </section>
  );
}

function SortableChart({ item, editing }: { item: BoardItem; editing: boolean }) {
  const t = useT();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id, disabled: !editing });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative min-w-0",
        item.wide && "lg:col-span-2",
        editing && "ring-ring/40 rounded-(--radius-card) ring-2 ring-offset-2 ring-offset-transparent",
        isDragging && "z-10 opacity-80 shadow-lg",
      )}
    >
      {editing && (
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={t.dashboard.arrange.handle(item.title)}
          className="border-border bg-surface text-muted hover:text-foreground focus-visible:outline-ring absolute top-2 left-1/2 z-10 flex h-7 w-12 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full border shadow-sm focus-visible:outline-2 active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripIcon />
        </button>
      )}
      {item.node}
    </div>
  );
}

function GripIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 8" className="h-2 w-5 fill-current">
      {[2, 8, 14].flatMap((cx) => [
        <circle key={`${cx}-t`} cx={cx + 1} cy="1.5" r="1.5" />,
        <circle key={`${cx}-b`} cx={cx + 1} cy="6.5" r="1.5" />,
      ])}
    </svg>
  );
}
