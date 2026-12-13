import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { FreeTable, Reservation } from "../../features/Reservation/reservationApi";
import { useFreeTables, useSeatGuests } from "../../features/Reservation/useReservations";

type SeatGuestsDialogProps = {
  reservation: Reservation;
  onClose: () => void;
};

// "Placér gæster": the waiter picks one or more free tables for the reservation (M.8).
// The free tables come from GET /api/tables/available for the reservation's time slot.
export default function SeatGuestsDialog({ reservation, onClose }: SeatGuestsDialogProps) {
  const freeTables = useFreeTables(reservation, true);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Placér {reservation.customerName}</DialogTitle>
          <DialogDescription>
            {reservation.numberOfGuests} gæster kl. {reservation.resTime.slice(0, 5)}. Vælg et eller flere borde.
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
      {/* Big touch-friendly table buttons. Chosen = filled with the primary colour. */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {tables.map((table) => {
          const isChosen = chosen.includes(table.tableNumber);
          return (
            <Button
              key={table.tableNumber}
              variant={isChosen ? "default" : "outline"}
              aria-pressed={isChosen}
              className="h-16 flex-col gap-0"
              onClick={() => toggle(table.tableNumber)}
            >
              <span className="text-lg font-semibold">Bord {table.tableNumber}</span>
              <span className="text-xs opacity-80">{table.seats} pladser</span>
            </Button>
          );
        })}
      </div>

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