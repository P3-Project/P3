import { apiClient,sendJson } from "../../lib/api-client";
import { currentStaff } from "@/lib/session";

// Mirrors ReservationDto in ReservationDtos.java
export type ReservationStatus = "booked" | "seated" | "completed" | "cancelled" | "no_show";

export type Reservation = {
  reservationId: number;
  customerName: string;
  customerPhone: string | null;
  resDate: string; // "yyyy-mm-dd"
  resTime: string; // "HH:mm:ss"
  duration: number | null; // minutes, 120 by default
  numberOfGuests: number;
  specialRequest: string | null;
  status: ReservationStatus;
  tables: number[]; // the tables the guests have been given, empty until they are seated
};

// What the form sends when a reservation is created or changed.
// Matches ReservationRequest in ReservationDtos.java (no id, status or duration:
// the backend sets those itself).'
export type NewReservation = {
  customerName: string;
  customerPhone: string | null;
  resDate: string; // "yyyy-mm-dd"
  resTime: string; // "HH:mm"
  numberOfGuests: number;
  specialRequest: string | null;
};

// A table from GET /api/tables/available (mirrors RestaurantTable.java)
export type FreeTable = {
  tableNumber: number;
  seats: number;
};

// --- Reading ---

// GET /api/reservations?date=...&upcoming=true
// Only guests who are still expected or sitting now, sorted by time.
// Cancelled, completed and no-show reservations are left out by the backend.
export function getUpcomingReservations(date: string) {
  return apiClient<Reservation[]>(`/reservations?date=${encodeURIComponent(date)}&upcoming=true`);
}

// Fetches every reservation dated BEFORE the given day (yyyy-mm-dd)
export async function getPastReservations(before: string): Promise<Reservation[]> {
  const res = await fetch(`/api/reservations?before=${before}`);
  if (!res.ok) throw new Error("Kunne ikke hente tidligere reservationer");
  return res.json();
}

// GET /api/tables/available -> the tables that are free for this reservation's time slot.
// guests=1 on purpose: we want EVERY free table, so the waiter can also combine small tables
// for a big group. The list is sorted by seats, so the smallest table comes first.
// excludeReservation: the reservation must not block itself.
export function getFreeTables(r: Reservation) {
  const params = new URLSearchParams({
    date: r.resDate,
    time: r.resTime.slice(0, 5), // "18:00:00" -> "18:00"
    guests: "1",
    duration: String(r.duration ?? 120),
    excludeReservation: String(r.reservationId),
  });
  return apiClient<FreeTable[]>(`/tables/available?${params}`);
}


// --- Changing ---
// Every call returns the updated reservation (ReservationDto).

// POST/api/reservations
export function createReservation(data: NewReservation) {
  return sendJson<Reservation>("/reservations", "POST", { ...data, staffId: currentStaff()?.staffId ?? null });
}

// PUT /api/reservations/{id} -> only allowed while the reservation is booked
export function updateReservation(id: number, data: NewReservation) {
  return sendJson<Reservation>(`/reservations/${id}`, "PUT", data);
}

// DELETE /api/reservations/{id} -> status "cancelled". The row is kept in the database.
export function cancelReservation(id: number) {
  return apiClient<Reservation>(`/reservations/${id}`, { method: "DELETE" });
}

// POST /api/reservations/{id}/tables -> give the guests one or more tables.
// The backend checks that the tables are free and have enough seats together.
export function assignTables(id: number, tables: number[]) {
  return sendJson<Reservation>(`/reservations/${id}/tables`, "POST", { tables });
}

// The status changes: booked -> seated -> completed, or booked -> no_show
export function markArrived(id: number) {
  return apiClient<Reservation>(`/reservations/${id}/arrived`, { method: "POST" });
}

export function markLeft(id: number) {
  return apiClient<Reservation>(`/reservations/${id}/left`, { method: "POST" });
}

export function markNoShow(id: number) {
  return apiClient<Reservation>(`/reservations/${id}/no-show`, { method: "POST" });
}