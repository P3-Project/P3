import { apiClient, sendJson } from "../../lib/api-client";
import type { Reservation } from "./reservationApi";

// Matches RestaurantTable.java. posX and posY are grid squares on that area's
// floor plan, filled in by migration V6. They only compare within one area:
// a table in the main room and one on the terrace are never neighbours.
export type RestaurantTable = {
  tableNumber: number;
  seats: number;
  area: string;
  posX: number | null;
  posY: number | null;
};

// The keys live in the database (see the CHECK constraint in V6); the Danish
// names are only for the screen.
export const AREA_LABELS: Record<string, string> = {
  main: "Indenfor",
  counter: "Kasseområdet",
  terrace: "Terrassen",
  entrance: "Indgangsområdet",
};
export const AREA_ORDER = ["main", "counter", "terrace", "entrance"];

export function getTables() {
  return apiClient<RestaurantTable[]>("/tables");
}

// The tables that are taken at that moment. Everything else is free, whatever
// its size: a party of 8 is seated by picking two tables that are free, not by
// finding one table with 8 seats.
export function getOccupiedTables(date: string, time: string) {
  return apiClient<RestaurantTable[]>(
    `/tables/occupied?date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}`,
  );
}

// POST /api/reservations/{id}/tables -> AssignTablesRequest in ReservationController
export function assignTables(reservationId: number, tables: number[]) {
  return sendJson<Reservation>(`/reservations/${reservationId}/tables`, "POST", { tables });
}
