import { useState } from "react";
import { Ellipsis, Pencil, Trash2, UserX } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Reservation } from "../../features/Reservation/reservationApi";
import { endTime } from "../../features/Reservation/timeSlots";
import {
  useCancelReservation,
  useMarkArrived,
  useMarkLeft,
  useMarkNoShow,
} from "../../features/Reservation/useReservations";
import EditReservationDialog from "./EditReservationDialog";
import SeatGuestsDialog from "./SeatGuestsDialog";

type UpcomingReservationsProps = {
  reservations: Reservation[];
};

// Today's guests who are still expected or sitting now (GET /api/reservations?date=...&upcoming=true).
// A reservation leaves this list when it is cancelled, completed or marked as a no-show.
export default function UpcomingReservations({ reservations }: UpcomingReservationsProps) {
  const totalGuests = reservations.reduce((total, r) => total + r.numberOfGuests, 0);

  const formattedDate = new Date().toLocaleDateString("da-DK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="w-full rounded-xl border border-gray-200 bg-white p-6">
      <h2 className="text-xl font-semibold text-gray-900">Kommende reservationer</h2>
      <p className="mt-2 text-sm text-gray-500">{formattedDate}</p>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="bg-[#F8F4EE] text-gray-900">
            <tr className="border-b border-gray-200">
              {/* Fixed widths for the short columns; Navn and Ønsker share the rest.
                  w-px on the last column = "as narrow as the buttons allow". */}
              <th className="w-20 px-4 py-4">Tid</th>
              <th className="px-4 py-4">Navn</th>
              <th className="w-20 px-4 py-4">Gæster</th>
              <th className="w-20 px-4 py-4">Bord</th>
              <th className="px-4 py-4">Ønsker</th>
              <th className="w-px px-4 py-4">
                <span className="sr-only">Handlinger</span>
              </th>
            </tr>
          </thead>

          <tbody>
            {reservations.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Ingen kommende reservationer
                </td>
              </tr>
            )}

            {reservations.map((reservation) => (
              <ReservationRow key={reservation.reservationId} reservation={reservation} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Counted from the list in the browser */}
      <div className="border-t border-gray-200 px-4 py-5 text-sm text-gray-500">
        {reservations.length} reservationer · {totalGuests} gæster
      </div>
    </section>
  );
}

// One reservation. What the waiter can do depends on where the reservation is in its life:
//   booked, no table  -> "Placér gæster" (choose tables + arrived), edit, "..." (no-show, cancel)
//   booked, has table -> "Ankommet" (the table was kept in advance), edit, "..." (no-show, cancel)
//   seated            -> "Gået" (the guests have left -> completed, leaves the list)
function ReservationRow({ reservation }: { reservation: Reservation }) {
  const [editing, setEditing] = useState(false);
  const [seating, setSeating] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const cancel = useCancelReservation();
  const noShow = useMarkNoShow();
  const arrived = useMarkArrived();
  const left = useMarkLeft();

  const id = reservation.reservationId;
  const isBooked = reservation.status === "booked";
  const isSeated = reservation.status === "seated";
  const hasTables = reservation.tables.length > 0;

  // Only one action at a time per row, so a double tap can't send two requests
  const busy = cancel.isPending || noShow.isPending || arrived.isPending || left.isPending;
  // The newest error from any of the actions, with the backend's Danish message
  const error = cancel.error ?? noShow.error ?? arrived.error ?? left.error;

  return (
    <>
      <tr className="border-b border-gray-200 align-top hover:bg-gray-50">
        {/* Start and end, e.g. "18:45–20:45". A reservation lasts 2 hours (DEFAULT_DURATION in ReservationService). */}
        <td className="px-4 py-5 font-medium whitespace-nowrap tabular-nums">
          {reservation.resTime.slice(0, 5)}–{endTime(reservation.resTime, reservation.duration ?? 120)}
        </td>

        <td className="px-4 py-5">
          {reservation.customerName}
          {reservation.customerPhone && <p className="text-sm text-gray-500">{reservation.customerPhone}</p>}
          {isSeated && (
            <span className="mt-1 inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
              Ankommet
            </span>
          )}
        </td>

        <td className="px-4 py-5">{reservation.numberOfGuests}</td>

        {/* The tables from the backend, e.g. "3 + 4" for a big group. A dash until a table is given. */}
        <td className="px-4 py-5 tabular-nums">{hasTables ? reservation.tables.join(" + ") : "–"}</td>

        <td className="px-4 py-5">{reservation.specialRequest || "–"}</td>

        <td className="px-4 py-4">
          {confirmCancel ? (
            // Inline confirmation instead of a pop-up: the same pattern as removing a sent dish
            <div className="flex items-center justify-end gap-2 whitespace-nowrap">
              <span className="text-sm">Annullér reservationen?</span>
              <Button
                variant="destructive"
                className="h-11"
                disabled={busy}
                onClick={() => cancel.mutate(id, { onSuccess: () => setConfirmCancel(false) })}
              >
                Ja, annullér
              </Button>
              <Button variant="outline" className="h-11" onClick={() => setConfirmCancel(false)}>
                Behold
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-2 whitespace-nowrap">
              {/* The main action for this row */}
              {isBooked && !hasTables && (
                <Button className="h-11" disabled={busy} onClick={() => setSeating(true)}>
                  Placér gæster
                </Button>
              )}
              {isBooked && hasTables && (
                <Button className="h-11" disabled={busy} onClick={() => arrived.mutate(id)}>
                  Ankommet
                </Button>
              )}
              {isSeated && (
                <Button variant="outline" className="h-11" disabled={busy} onClick={() => left.mutate(id)}>
                  Gået
                </Button>
              )}

              {/* Edit, no-show and cancel only make sense before the guests have arrived.
                  Editing is used often, so it gets its own button. No-show and cancel are rarer and
                  can't be undone, so they sit one tap further away in the "..." menu. */}
              {isBooked && (
                <>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={`Ret reservationen for ${reservation.customerName}`}
                    disabled={busy}
                    onClick={() => setEditing(true)}
                  >
                    <Pencil />
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className={buttonVariants({ variant: "outline", size: "icon" })}
                      aria-label={`Flere handlinger for ${reservation.customerName}`}
                      disabled={busy}
                    >
                      <Ellipsis />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-auto">
                      <DropdownMenuItem className="h-11 whitespace-nowrap" onClick={() => noShow.mutate(id)}>
                        <UserX />
                        Udeblevet
                      </DropdownMenuItem>
                      <DropdownMenuItem className="h-11 whitespace-nowrap" variant="destructive" onClick={() => setConfirmCancel(true)}>
                        <Trash2 />
                        Annullér reservation
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          )}
        </td>
      </tr>

      {/* Show what went wrong right under the row it happened in */}
      {error && (
        <tr>
          <td colSpan={6} role="alert" className="px-4 pb-4 text-sm text-red-600">
            {error.message}
          </td>
        </tr>
      )}

      {/* The dialogs are only mounted while open, so each opening starts fresh */}
      {editing && <EditReservationDialog reservation={reservation} onClose={() => setEditing(false)} />}
      {seating && <SeatGuestsDialog reservation={reservation} onClose={() => setSeating(false)} />}
    </>
  );
}