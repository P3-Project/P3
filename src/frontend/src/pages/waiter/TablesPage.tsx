import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { useOpenOrders } from "@/features/orders/api";
import type { OrderDto } from "@/features/orders/history";
import { useUpcomingReservations } from "@/features/Reservation/useReservations";
import type { Reservation } from "@/features/Reservation/reservationApi";
import FloorPlan, { PlanLegend, commonFrame, type TableState } from "@/features/tables/FloorPlan";
import { FLOOR_PLAN, areaOf, type Area } from "@/features/tables/tableLayout";
import { useTables } from "@/features/tables/useTables";

// "/waiter": the restaurant seen from above. Tapping a table opens "/waiter/<number>".
// The chosen area is kept in the URL (?omraade=terrassen), so coming back from a table
// lands on the same area instead of jumping back to "Indenfor".
export default function TablesPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tables = useTables();
  const openOrders = useOpenOrders();
  const reservations = useUpcomingReservations(todayIso());

  // tableNumber -> seats. The plan only knows WHERE a table is; the seats come from the database.
  const seats = useMemo(() => new Map((tables.data ?? []).map((t) => [t.tableNumber, t.seats])), [tables.data]);

  // Tables in the database that nobody has placed on the plan yet get their own tab,
  // so a new table can always be used, even before floorPlan.ts is updated.
  const areas = useMemo(() => withUnplaced(FLOOR_PLAN, [...seats.keys()]), [seats]);
  const frame = useMemo(() => commonFrame(areas, seats), [areas, seats]);

  if (tables.isPending || openOrders.isPending) {
    return <p className="p-8 text-muted-foreground">Indlæser borde...</p>;
  }
  if (tables.isError || openOrders.isError) {
    return <p className="p-8 text-destructive">Kunne ikke hente borde eller ordrer fra serveren.</p>;
  }

  // Reservations are an extra on this page: if they fail to load, the plan still works for orders
  const stateOf = tableStates(openOrders.data, reservations.data ?? []);
  const area = areas.find((a) => a.id === params.get("omraade")) ?? areas[0];

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      {/* One tab per area. The badge shows how many tables are taken there right now. */}
      <div role="tablist" aria-label="Områder" className="flex flex-wrap gap-2">
        {areas.map((a) => {
          const inDb = a.tables.filter((t) => seats.has(t.tableNumber));
          const busy = inDb.filter((t) => isTaken(stateOf(t.tableNumber))).length;
          const selected = a.id === area.id;
          return (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setParams({ omraade: a.id }, { replace: true })}
              className={`flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition ${
                selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              {a.name}
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  selected ? "bg-primary-foreground/20" : busy > 0 ? "bg-primary/10 text-primary" : "text-muted-foreground"
                }`}
                aria-label={`${busy} af ${inDb.length} borde optaget`}
              >
                {busy}/{inDb.length}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-border bg-card">
        {/* On a phone the plan keeps a minimum width and can be scrolled sideways,
            so the tables stay big enough to tap (Apple's 44 px minimum) */}
        <div className="min-h-0 flex-1 overflow-x-auto p-2">
          <FloorPlan
            area={area}
            seats={seats}
            stateOf={stateOf}
            onTableClick={(n) => navigate(`/waiter/${n}`)}
            frame={frame}
            className="h-full w-full min-w-[760px]"
          />
        </div>
        <div className="border-t border-border px-4 py-2.5">
          <PlanLegend kinds={["free", "occupied", "seated", "reserved"]} />
        </div>
      </div>
    </div>
  );
}

// --- Helpers ---

// Decides what each table shows. An open order wins over a reservation, because then the
// guests are clearly sitting there. Next come guests who have arrived, then a booking later today.
function tableStates(openOrders: OrderDto[], reservations: Reservation[]) {
  return (tableNumber: number): TableState => {
    const order = openOrders.find((o) => o.tableNumber === tableNumber);
    if (order) {
      const dishes = order.items.filter((l) => !l.voidedAt).reduce((sum, l) => sum + l.quantity, 0);
      return { kind: "occupied", label: `${dishes} ${dishes === 1 ? "ret" : "retter"}` };
    }
    const forTable = reservations.filter((r) => r.tables.includes(tableNumber));
    if (forTable.some((r) => r.status === "seated")) return { kind: "seated", label: "Ankommet" };
    const next = forTable
      .filter((r) => r.status === "booked")
      .sort((a, b) => a.resTime.localeCompare(b.resTime))[0];
    if (next) return { kind: "reserved", label: next.resTime.slice(0, 5) };
    return { kind: "free" };
  };
}

function isTaken(state: TableState) {
  return state.kind === "occupied" || state.kind === "seated";
}

// Adds an "Andre borde" area for database tables that are not on the plan, laid out in rows
function withUnplaced(areas: Area[], tableNumbers: number[]): Area[] {
  const unplaced = tableNumbers.filter((n) => !areaOf(n)).sort((a, b) => a - b);
  if (unplaced.length === 0) return areas;
  const perRow = 8;
  return [
    ...areas,
    {
      id: "andre",
      name: "Andre borde",
      landmarks: [],
      tables: unplaced.map((tableNumber, i) => ({ tableNumber, x: (i % perRow) * 3.4, y: Math.floor(i / perRow) * 4 })),
    },
  ];
}

// Today's date as yyyy-mm-dd in local time (toISOString would give UTC and can be a day off)
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}