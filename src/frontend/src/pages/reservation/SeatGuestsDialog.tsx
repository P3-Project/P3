import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import FloorPlan, { PlanLegend, commonFrame } from "@/features/tables/FloorPlan";
import { FLOOR_PLAN, areaOf } from "@/features/tables/tableLayout";
import { useTables } from "@/features/tables/useTables";
import type { FreeTable, Reservation } from "../../features/Reservation/reservationApi";
import { useFreeTables, useSeatGuests } from "../../features/Reservation/useReservations";

type SeatGuestsDialogProps = {
  reservation: Reservation;
  onClose: () => void;
};

// "Placér gæster": the waiter picks one or more free tables for the reservation (M.8)
// by tapping them on the floor plan. The free tables come from GET /api/tables/available
// for the reservation's time slot; every other table is shown, but can't be chosen.
export default function SeatGuestsDialog({ reservation, onClose }: SeatGuestsDialogProps) {
  const freeTables = useFreeTables(reservation, true);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>Placér {reservation.customerName}</DialogTitle>
          <DialogDescription>
            {reservation.numberOfGuests} gæster kl. {reservation.resTime.slice(0, 5)}. Tryk på et eller flere borde på planen.
          </DialogDescription>
        </DialogHeader>

        {freeTables.isPending && <p className="text-muted-foreground">Henter ledige borde...</p>}
        {freeTables.isError && <p className="text-red-600">Kunne ikke hente ledige borde.</p>}
        {freeTables.data && (
          // Mounted only when the tables are here, so the first choice can be made from the data
          <TablePicker reservation={reservation} tables={freeTables.data} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TablePicker({ reservation, tables, onDone }: { reservation: Reservation; tables: FreeTable[]; onDone: () => void }) {
  const guests = reservation.numberOfGuests;

  // Start with the smallest table that fits the whole group, the way PPSH seats guests today.
  // The list is sorted by seats, so that is the first one with enough seats.
  // If none fits alone, nothing is chosen, and the waiter combines tables.
  const [chosen, setChosen] = useState<number[]>(() => {
    const smallestThatFits = tables.find((t) => t.seats >= guests);
    return smallestThatFits ? [smallestThatFits.tableNumber] : [];
  });

  const seat = useSeatGuests();

  const chosenSeats = tables.filter((t) => chosen.includes(t.tableNumber)).reduce((sum, t) => sum + t.seats, 0);
  const enoughSeats = chosenSeats >= guests; // the backend checks the same thing

  function toggle(tableNumber: number) {
    setChosen((current) =>
      current.includes(tableNumber) ? current.filter((n) => n !== tableNumber) : [...current, tableNumber],
    );
  }

  function save(arrivedNow: boolean) {
    seat.mutate({ id: reservation.reservationId, tables: chosen, arrivedNow }, { onSuccess: onDone });
  }

  if (tables.length === 0) {
    return <p className="text-red-600">Der er ingen ledige borde i dette tidsrum.</p>;
  }

  return (
    <>
      <PlanPicker tables={tables} chosen={chosen} onToggle={toggle} />

      {/* Running count, so the waiter can see when a combination is big enough */}
      <p className={enoughSeats ? "text-green-700" : "text-muted-foreground"}>
        {chosenSeats} af {guests} pladser valgt
      </p>

      {seat.isError && (
        <p role="alert" className="text-red-600">
          {seat.error.message}
        </p>
      )}

      <DialogFooter>
        {/* Keep the table for guests who are not here yet, e.g. a special request for a table */}
        <Button variant="outline" className="h-11" disabled={!enoughSeats || seat.isPending} onClick={() => save(false)}>
          Reservér bord
        </Button>
        {/* The normal case: the guests are standing at the door */}
        <Button className="h-11" disabled={!enoughSeats || seat.isPending} onClick={() => save(true)}>
          {seat.isPending ? "Gemmer..." : "Placér nu"}
        </Button>
      </DialogFooter>
    </>
  );
}

// The floor plan in "choose" mode: free tables can be tapped, the rest are greyed out.
// Opens on the area of the table that was chosen in advance, so the waiter sees it at once.
function PlanPicker({ tables, chosen, onToggle }: { tables: FreeTable[]; chosen: number[]; onToggle: (n: number) => void }) {
  const seats = useMemo(() => new Map(tables.map((t) => [t.tableNumber, t.seats])), [tables]);
  const free = useMemo(() => new Set(tables.map((t) => t.tableNumber)), [tables]);
  const allSeats = useAllSeats(seats);
  const frame = useMemo(() => commonFrame(FLOOR_PLAN, allSeats), [allSeats]);

  // Free tables that are not on the plan (a new table nobody has placed yet) are listed as buttons
  const unplaced = tables.filter((t) => !areaOf(t.tableNumber));

  const [areaId, setAreaId] = useState(() => (chosen[0] !== undefined ? areaOf(chosen[0])?.id : undefined) ?? FLOOR_PLAN[0].id);
  const area = FLOOR_PLAN.find((a) => a.id === areaId) ?? FLOOR_PLAN[0];

  return (
    <div className="grid gap-3">
      <div role="tablist" aria-label="Områder" className="flex flex-wrap gap-2">
        {FLOOR_PLAN.map((a) => {
          const freeHere = a.tables.filter((t) => free.has(t.tableNumber)).length;
          const chosenHere = a.tables.filter((t) => chosen.includes(t.tableNumber)).length;
          const selected = a.id === area.id;
          return (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setAreaId(a.id)}
              className={`flex h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition ${
                selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              {a.name}
              <span className={`text-xs tabular-nums ${selected ? "opacity-80" : "text-muted-foreground"}`}>
                {chosenHere > 0 ? `${chosenHere} valgt` : `${freeHere} ledige`}
              </span>
            </button>
          );
        })}
      </div>

            <div className="h-[min(60vh,560px)] rounded-xl border border-border bg-card p-1.5">
        <FloorPlan
          area={area}
          seats={allSeats}
          stateOf={(n) => (chosen.includes(n) ? { kind: "chosen" } : free.has(n) ? { kind: "free" } : { kind: "unavailable" })}
          onTableClick={onToggle}
          frame={frame}
          className="h-full w-full"
        />
      </div>

      {unplaced.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          Ikke på planen:
          {unplaced.map((t) => (
            <Button key={t.tableNumber} size="sm" variant={chosen.includes(t.tableNumber) ? "default" : "outline"}
              aria-pressed={chosen.includes(t.tableNumber)} onClick={() => onToggle(t.tableNumber)}>
              Bord {t.tableNumber} · {t.seats} pl.
            </Button>
          ))}
        </div>
      )}

      <PlanLegend kinds={["free", "chosen", "unavailable"]} />
    </div>
  );
}

// The plan also draws the tables that are NOT free (greyed out), so it needs every table's seats,
// not only the free ones. Falls back to the free list while GET /api/tables is loading.
function useAllSeats(freeSeats: Map<number, number>) {
  const all = useTables();
  return useMemo(
    () => (all.data ? new Map(all.data.map((t) => [t.tableNumber, t.seats])) : freeSeats),
    [all.data, freeSeats],
  );
}