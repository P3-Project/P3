import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Reservation } from "../../features/Reservation/reservationApi";
import { useUpdateReservation } from "../../features/Reservation/useReservations";
import TimeSelect from "./TimeSelect";

type EditReservationDialogProps = {
  reservation: Reservation;
  onClose: () => void;
};

const labelClass = "flex flex-col gap-2 text-sm text-gray-900";
const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none placeholder:text-gray-400 focus:border-gray-400 disabled:bg-gray-100 disabled:text-gray-500";

// The pencil: change a booked reservation (PUT /api/reservations/{id}).
// Same fields and same checks as "Ny reservation". The duration stays as it was.
export default function EditReservationDialog({ reservation, onClose }: EditReservationDialogProps) {
  // Start from the reservation as it is now. Every field is a string, like <input> gives us.
  const [form, setForm] = useState({
    customerName: reservation.customerName,
    customerPhone: reservation.customerPhone ?? "",
    resDate: reservation.resDate,
    resTime: reservation.resTime.slice(0, 5), // "18:00:00" -> "18:00"
    numberOfGuests: String(reservation.numberOfGuests),
    specialRequest: reservation.specialRequest ?? "",
  });
  const [error, setError] = useState<string | null>(null);

  const update = useUpdateReservation();
  // Once a table is given, the backend refuses changes to date, time and guests (the table was
  // checked for exactly those), so the fields are locked here too, with a short explanation.
  const locked = reservation.tables.length > 0;


  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // Instant feedback in the browser. The backend checks the same rules again.
    if (!form.customerName.trim()) return setError("Navn er påkrævet");
    if (!form.resDate) return setError("Vælg en dato");
    if (!form.resTime) return setError("Vælg et tidspunkt");
    setError(null);

    update.mutate(
      {
        id: reservation.reservationId,
        data: {
          customerName: form.customerName.trim(),
          customerPhone: form.customerPhone.trim() || null,
          resDate: form.resDate,
          resTime: form.resTime,
          numberOfGuests: Number(form.numberOfGuests),
          specialRequest: form.specialRequest.trim() || null,
        },
      },
      { onSuccess: onClose },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ret reservation</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className={labelClass}>
            Navn
            <input name="customerName" value={form.customerName} onChange={handleChange} className={inputClass} />
          </label>

          <label className={labelClass}>
            Telefonnummer
            <input name="customerPhone" type="tel" value={form.customerPhone} onChange={handleChange} className={inputClass} />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className={labelClass}>
              Dato
              <input name="resDate" type="date" disabled={locked} value={form.resDate} onChange={handleChange} className={inputClass} />
            </label>
            <label className={labelClass}>
              Tidspunkt
              <TimeSelect name="resTime" disabled={locked} value={form.resTime} onChange={handleChange} className={inputClass} />
            </label>
          </div>

          <label className={labelClass}>
            {locked && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Gæsterne har allerede bord {reservation.tables.join(" + ")}, så dato, tid og antal gæster er låst.
              </p>
            )}
            Antal gæster
            <select name="numberOfGuests" value={form.numberOfGuests} onChange={handleChange} className={inputClass}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            Bemærkninger (valgfrit)
            <textarea name="specialRequest" rows={3} value={form.specialRequest} onChange={handleChange} className={inputClass} />
          </label>

          {/* Our own check first, otherwise the backend's message (e.g. "Kun bookede reservationer kan rettes") */}
          {(error ?? update.error?.message) && (
            <p role="alert" className="text-sm text-red-600">
              {error ?? update.error?.message}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
              Fortryd
            </Button>
            <Button type="submit" className="h-11" disabled={update.isPending}>
              {update.isPending ? "Gemmer..." : "Gem ændringer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}