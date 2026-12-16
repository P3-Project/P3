import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  AREA_LABELS,
  FEATURES,
  areasOf,
  cropBox,
  isVertical,
  tileBox,
  useBoxSize,
} from "@/features/tables/floorPlan";
import { useTables, type RestaurantTable } from "@/features/tables/useTables";
import PlanFeatures from "@/features/tables/PlanFeatures";
import TableShape from "@/features/tables/TableShape";
import { getOccupiedTables } from "./tablesApi";

type Props = {
  date: string;              // "yyyy-mm-dd"
  time: string;              // "HH:mm"
  guests: number;
  value: number[];           // table numbers the waiter has picked
  onChange: (tables: number[]) => void;
  // Off when the surrounding screen already counts the seats, so the waiter is
  // not told the same thing twice.
  showSummary?: boolean;
};

export default function TableMap({ date, time, guests, value, onChange, showSummary = true }: Props) {
  const [area, setArea] = useState("main");

  // The plan scales to whatever width it gets, so it never scrolls sideways.
  const { ref: boxRef, width: boxWidth } = useBoxSize();

  const tablesQuery = useTables();
  const occupiedQuery = useQuery({
    queryKey: ["tables", "occupied", date, time],
    queryFn: () => getOccupiedTables(date, time),
    enabled: Boolean(date && time),
  });

  const tables = tablesQuery.data ?? [];
  const occupied = useMemo(
    () => new Set((occupiedQuery.data ?? []).map((t) => t.tableNumber)),
    [occupiedQuery.data],
  );

  const areas = useMemo(() => areasOf(tables), [tables]);

  const here = tables.filter((t) => t.area === area);
  const placed = here.filter((t) => t.posX != null && t.posY != null);
  const unplaced = here.filter((t) => t.posX == null || t.posY == null);

  const box = useMemo(
    () => cropBox(placed, FEATURES.filter((f) => f.area === area)),
    [placed, area],
  );

  // Fractional on purpose. Rounding up or holding a minimum makes the plan
  // wider than its column, and a flex child will not shrink below its own
  // content, so the tables spill out of the board instead of scaling down.
  // Capped so a room with three tables does not get enormous tiles.
  const cell = boxWidth > 0 ? Math.min(boxWidth / box.cols, 38) : 0;

  const selectedSeats = tables
    .filter((t) => value.includes(t.tableNumber))
    .reduce((sum, t) => sum + t.seats, 0);
  const short = guests - selectedSeats;

  function toggle(t: RestaurantTable) {
    if (occupied.has(t.tableNumber)) return;
    onChange(
      value.includes(t.tableNumber)
        ? value.filter((n) => n !== t.tableNumber)
        : [...value, t.tableNumber],
    );
  }

  if (tablesQuery.isPending) {
    return <p className="text-sm text-gray-500">Henter bordplan...</p>;
  }
  if (tablesQuery.isError) {
    return <p className="text-sm text-red-600">Kunne ikke hente bordplanen.</p>;
  }
  if (!date || !time) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
        Vælg dato og tidspunkt, så viser vi hvilke borde der er ledige.
      </p>
    );
  }

  function tile(t: RestaurantTable) {
    const taken = occupied.has(t.tableNumber);
    const picked = value.includes(t.tableNumber);
    const { size, left, top } = tileBox(t, box, cell);

    // State is never carried by colour alone: a taken table is hatched and says
    // so in its label, a picked one carries a check mark.
    const surface = taken
      ? "fill-[#F3F4F6] stroke-[#D1D5DB]"
      : picked
        ? "fill-[#5A6B2A] stroke-[#3F4D1C]"
        : "fill-white stroke-gray-300";
    const chair = taken
      ? "fill-gray-300"
      : picked
        ? "fill-[#5A6B2A]/40"
        : "fill-gray-300";

    return (
      <button
        key={t.tableNumber}
        type="button"
        onClick={() => toggle(t)}
        aria-disabled={taken}
        aria-pressed={picked}
        aria-label={
          `Bord ${t.tableNumber}, ${t.seats} pladser, ` +
          (taken ? "optaget" : picked ? "valgt" : "ledig")
        }
        className={
          "@container absolute transition-all duration-150 " +
          "focus:outline-none focus-visible:rounded-xl focus-visible:ring-2 " +
          "focus-visible:ring-offset-1 focus-visible:ring-[#5A6B2A] " +
          (taken ? "cursor-not-allowed " : "cursor-pointer hover:-translate-y-0.5")
        }
        style={{ left, top, width: size, height: size, touchAction: "manipulation" }}
      >
        <TableShape
          seats={t.seats}
          vertical={isVertical(t.tableNumber, t.seats)}
          surface={surface}
          chair={chair}
        />
        <span className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={
              "font-semibold leading-none text-[clamp(0.7rem,26cqmin,1.1rem)] " +
              (picked ? "text-white" : taken ? "text-gray-500" : "text-gray-900")
            }
          >
            {t.tableNumber}
          </span>
          {(picked || taken) && (
            <span
              className={
                "mt-0.5 text-[clamp(0.5rem,16cqmin,0.75rem)] leading-none " +
                (picked ? "text-white/80" : "text-gray-500")
              }
            >
              {picked ? "✓" : "optaget"}
            </span>
          )}
        </span>
      </button>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {/* Areas. Plain buttons rather than a tablist, so the keyboard behaviour
          is the one people already expect from buttons. */}
      <div className="flex flex-wrap gap-2">
        {areas.map((a) => {
          const on = a === area;
          return (
            <button
              key={a}
              type="button"
              onClick={() => setArea(a)}
              aria-pressed={on}
              className={
                "inline-flex h-9 items-center rounded-full px-4 text-sm transition-colors " +
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5A6B2A] " +
                "focus-visible:ring-offset-2 " +
                (on
                  ? "bg-[#5A6B2A] font-semibold text-white shadow-sm"
                  : "border border-gray-200 bg-white text-gray-600 " +
                    "hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900")
              }
            >
              {AREA_LABELS[a] ?? a}
            </button>
          );
        })}
      </div>

      <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-gray-200/80 bg-[#FBF8F4] p-3 sm:p-4">
        {/* The measured box carries no padding or border of its own, so what
            it reports is exactly the room the plan has to draw in. */}
        <div ref={boxRef} className="w-full min-w-0">
        <div
          className="relative mx-auto"
          style={{
            width: box.cols * cell,
            height: box.rows * cell,
            // A faint square grid, so the plan reads as a floor and not as
            // tiles floating in a box. One dot per grid square.
            backgroundImage: "radial-gradient(#E4DACE 1px, transparent 1px)",
            backgroundSize: `${cell}px ${cell}px`,
            backgroundPosition: `${cell / 2}px ${cell / 2}px`,
          }}
        >
          <PlanFeatures area={area} box={box} cell={cell} />
          {cell > 0 && placed.map(tile)}
        </div>
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 px-1 text-xs text-gray-600">
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-gray-300 bg-white" />
          Ledig
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-[#3F4D1C] bg-[#5A6B2A]" />
          Valgt
        </li>
        <li className="flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded border border-gray-300"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg,#E5E7EB 0 3px,#F3F4F6 3px 6px)",
            }}
          />
          Optaget
        </li>
      </ul>

      {unplaced.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-gray-500">Uden plads på planen:</span>
          {unplaced.map((t) => (
            <button
              key={t.tableNumber}
              type="button"
              onClick={() => toggle(t)}
              aria-disabled={occupied.has(t.tableNumber)}
              aria-pressed={value.includes(t.tableNumber)}
              className="rounded-lg border border-gray-300 px-3 py-1 text-sm aria-disabled:opacity-40"
            >
              {t.tableNumber}
            </button>
          ))}
        </div>
      )}

      {/* role="status" so a screen reader hears the running total change. */}
      {showSummary && (
        <p
        role="status"
        className={
          "rounded-xl px-4 py-3 text-sm " +
          (short > 0 && value.length > 0
            ? "bg-red-50 text-red-900"
            : value.length > 0
              ? "bg-[#EEF1E4] text-[#36401B]"
              : "bg-gray-50 text-gray-600")
        }
      >
        {value.length === 0 ? (
          "Tryk på et eller flere borde."
        ) : (
          <>
            Valgt: bord {value.join(" + ")} — {selectedSeats} pladser til {guests}{" "}
            {guests === 1 ? "gæst" : "gæster"}.
            {short > 0 && (
              <span className="font-semibold">
                {" "}
                Der mangler {short} {short === 1 ? "plads" : "pladser"}.
              </span>
            )}
          </>
        )}
      </p>
      )}
    </div>
  );
}
