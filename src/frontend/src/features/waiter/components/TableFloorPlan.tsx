import { useState } from "react";

import {
  AREA_LABELS,
  FEATURES,
  areasOf,
  cropBox,
  isVertical,
  tileBox,
  useBoxSize,
} from "@/features/tables/floorPlan";
import TableShape from "@/features/tables/TableShape";
import PlanFeatures from "@/features/tables/PlanFeatures";
import type { OrderDto, RestaurantTable } from "../types";

type Props = {
  tables: RestaurantTable[];
  openOrders: OrderDto[];
  onSelect: (tableNumber: number) => void;
  // Rendered on the same row as the room tabs, so the plan does not lose a
  // whole row of the screen to a second strip of buttons.
  toolbar?: React.ReactNode;
};

function dishCount(openOrders: OrderDto[], tableNumber: number) {
  const order = openOrders.find((o) => o.tableNumber === tableNumber);
  return (order?.items ?? [])
    .filter((l) => !l.voidedAt) // cancelled dishes don't count
    .reduce((sum, l) => sum + l.quantity, 0);
}

// The table overview drawn as the restaurant actually looks, one room at a
// time so each room gets the whole screen. Same positions as the reservation
// picker: both read them from floorPlan.ts.
export default function TableFloorPlan({ tables, openOrders, onSelect, toolbar }: Props) {
  const areas = areasOf(tables);
  const [area, setArea] = useState(areas[0] ?? "main");
  const { ref, width, height } = useBoxSize();

  const here = tables.filter((t) => t.area === area);
  const placed = here.filter((t) => t.posX != null && t.posY != null);
  const box = cropBox(placed, FEATURES.filter((f) => f.area === area));

  // Fit the room in both directions, so it never scrolls and never spills out.
  // Fractional on purpose: rounding up makes the plan wider than its panel, and
  // a flex or grid child will not shrink below its own content.
  // Capped so a room with four tables does not fill the screen with four huge
  // tiles just because it has room to.
  const cell =
    width > 0 && height > 0
      ? Math.min(width / box.cols, height / box.rows, 56)
      : 0;

  function freeIn(a: string) {
    return tables.filter(
      (t) => t.area === a && dishCount(openOrders, t.tableNumber) === 0,
    ).length;
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        {areas.map((a) => {
          const on = a === area;
          const free = freeIn(a);
          const total = tables.filter((t) => t.area === a).length;
          return (
            <button
              key={a}
              type="button"
              onClick={() => setArea(a)}
              aria-pressed={on}
              // h-11: a comfortable target on a tablet, where this is tapped
              // with a thumb rather than clicked.
              className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                on
                  ? "bg-primary font-semibold text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              {AREA_LABELS[a] ?? a}
              <span className={on ? "text-primary-foreground/80" : "text-muted-foreground/70"}>
                {free}/{total}
              </span>
            </button>
          );
        })}
        {toolbar && <div className="ml-auto">{toolbar}</div>}
      </div>

      {/* min-h-0 and flex-1 together: without them the plan gets no height and
          nothing is drawn, because a flex item does not grow on its own.
          overflow-hidden is the belt and braces: if the measurement is ever
          stale, the plan is clipped rather than pushing the page taller. */}
      {/* Centred both ways. Centring only sideways leaves the room hanging from
          the top of the screen with all the empty space underneath it. */}
      <div
        ref={ref}
        className="flex min-h-0 w-full min-w-0 flex-1 items-center justify-center overflow-hidden"
      >
        <div
          className="relative"
          style={{
            width: box.cols * cell,
            height: box.rows * cell,
            maxWidth: "100%",
            maxHeight: "100%",
            // A faint square grid, so the plan reads as a floor rather than
            // tiles floating in a box. One dot per grid square.
            backgroundImage: "radial-gradient(var(--color-border) 1px, transparent 1px)",
            backgroundSize: `${cell}px ${cell}px`,
            backgroundPosition: `${cell / 2}px ${cell / 2}px`,
          }}
        >
          <PlanFeatures area={area} box={box} cell={cell} />
          {cell > 0 &&
            placed.map((t) => {
              const lines = dishCount(openOrders, t.tableNumber);
              const isOpen = lines > 0;
              const { size, left, top } = tileBox(t, box, cell);

              return (
                <button
                  key={t.tableNumber}
                  type="button"
                  onClick={() => onSelect(t.tableNumber)}
                  aria-label={
                    `Bord ${t.tableNumber}, ${t.seats} pladser, ` +
                    (isOpen
                      ? `${lines} ${lines === 1 ? "ret" : "retter"} bestilt`
                      : "ingen ordre")
                  }
                  // @container: the text is measured against THIS tile, so the
                  // number grows and shrinks with it, as in the list view.
                  className="@container absolute transition active:scale-[0.98] focus:outline-none focus-visible:rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  style={{ left, top, width: size, height: size }}
                >
                  <TableShape
                    seats={t.seats}
                    vertical={isVertical(t.tableNumber, t.seats)}
                    surface={
                      isOpen
                        ? "fill-primary stroke-primary"
                        : "fill-card stroke-border"
                    }
                    chair={isOpen ? "fill-primary/40" : "fill-muted-foreground/25"}
                  />
                  <span className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      className={`font-heading text-[clamp(1rem,26cqmin,3rem)] leading-none font-medium ${
                        isOpen ? "text-primary-foreground" : ""
                      }`}
                    >
                      {t.tableNumber}
                    </span>
                    {isOpen && (
                      <span className="mt-1 whitespace-nowrap rounded-full bg-primary-foreground px-1.5 text-[clamp(0.45rem,8cqmin,0.7rem)] font-medium text-primary">
                        {lines}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}
