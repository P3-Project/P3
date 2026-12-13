import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AREA_LABELS,
  AREA_ORDER,
  getOccupiedTables,
  getTables,
  type RestaurantTable,
} from "./tablesApi";

// The footprint a table occupies on the plan. Same rule as the floor plan
// tool, so the positions match the drawing.
function span(seats: number) {
  if (seats <= 2) return 2;
  if (seats <= 4) return 3;
  return 4;
}

// What we actually draw. A two-seater at its true footprint comes out around
// 22px wide in a narrow column, which is too small to hit reliably, so the
// range is squeezed: a small table grows, a big one stays put. Each tile is
// centred on its footprint, so nothing moves. Measured against the real
// layout, the closest pair (103 and 104 by the till) still clears by 0.3 of
// a square, so these numbers cannot be raised much further.
function tileSize(seats: number) {
  if (seats <= 2) return 3;
  if (seats <= 4) return 3.4;
  return 4;
}

type Props = {
  date: string;              // "yyyy-mm-dd"
  time: string;              // "HH:mm"
  guests: number;
  value: number[];           // table numbers the waiter has picked
  onChange: (tables: number[]) => void;
};

export default function TableMap({ date, time, guests, value, onChange }: Props) {
  const [area, setArea] = useState("main");

  // The plan is scaled to whatever width it gets, so it never scrolls sideways.
  // We measure the outer box and size the inner one, which cannot feed back.
  //
  // This has to be a callback ref, not an effect on a ref object: while the
  // tables are loading the component returns early, so the box is not in the
  // DOM yet and an effect with [] deps would attach to nothing and never run
  // again. A callback ref fires whenever the node appears or goes away.
  const [boxWidth, setBoxWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const boxRef = useCallback((node: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!node) return;
    setBoxWidth(node.getBoundingClientRect().width);   // first paint, no wait
    const ro = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    ro.observe(node);
    observer.current = ro;
  }, []);

  const tablesQuery = useQuery({ queryKey: ["tables"], queryFn: getTables });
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

  const areas = useMemo(() => {
    const present = new Set(tables.map((t) => t.area));
    return AREA_ORDER.filter((a) => present.has(a));
  }, [tables]);

  const here = tables.filter((t) => t.area === area);
  const placed = here.filter((t) => t.posX != null && t.posY != null);
  const unplaced = here.filter((t) => t.posX == null || t.posY == null);

  // Crop to the tables actually in this area, with one square of margin, so a
  // small room is not drawn inside a mostly empty grid.
  const box = useMemo(() => {
    if (placed.length === 0) return { x: 0, y: 0, cols: 8, rows: 6 };
    const xs = placed.map((t) => t.posX ?? 0);
    const ys = placed.map((t) => t.posY ?? 0);
    const right = Math.max(...placed.map((t) => (t.posX ?? 0) + span(t.seats)));
    const bottom = Math.max(...placed.map((t) => (t.posY ?? 0) + span(t.seats)));
    const x = Math.min(...xs) - 1;
    const y = Math.min(...ys) - 1;
    return { x, y, cols: right - x + 1, rows: bottom - y + 1 };
  }, [placed]);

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
    const foot = span(t.seats);
    const size = tileSize(t.seats) * cell - 3;

    // State is never carried by colour alone: a taken table is hatched and says
    // so in its label, a picked one carries a check mark and a ring.
    const look = taken
      ? "border-gray-300 text-gray-500"
      : picked
        ? "border-[#3F4D1C] bg-[#5A6B2A] text-white shadow-md ring-2 ring-[#5A6B2A]/25"
        : "border-gray-300/90 bg-white text-gray-900 shadow-sm " +
          "hover:-translate-y-0.5 hover:border-[#5A6B2A] hover:shadow-md";

    const hatch = taken
      ? {
          backgroundImage:
            "repeating-linear-gradient(45deg,#E5E7EB 0 5px,#F3F4F6 5px 10px)",
        }
      : undefined;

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
          "absolute flex flex-col items-center justify-center rounded-lg border " +
          "font-semibold leading-none transition-shadow " +
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 " +
          "focus-visible:ring-[#5A6B2A] " +
          (taken ? "cursor-not-allowed " : "cursor-pointer ") +
          look
        }
        style={{
          // Centred on the footprint, so a bigger tile grows outwards evenly.
          left: ((t.posX ?? 0) - box.x + foot / 2) * cell - size / 2,
          top: ((t.posY ?? 0) - box.y + foot / 2) * cell - size / 2,
          width: size,
          height: size,
          fontSize: Math.max(11, Math.min(16, cell * 0.72)),
          touchAction: "manipulation",
          ...hatch,
        }}
      >
        <span>{t.tableNumber}</span>
        <span className="mt-0.5 text-[0.65em] font-normal opacity-70">
          {picked ? "✓" : taken ? "optaget" : `${t.seats}p`}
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

      <div
        ref={boxRef}
        className="w-full min-w-0 overflow-hidden rounded-2xl border border-gray-200/80 bg-[#FBF8F4] p-3 sm:p-4"
      >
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
          {cell > 0 && placed.map(tile)}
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
    </div>
  );
}
