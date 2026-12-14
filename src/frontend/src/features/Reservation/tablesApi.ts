import { apiClient } from "../../lib/api-client";
import type { RestaurantTable } from "@/features/tables/useTables";

// The tables that are taken at that moment. Everything else is free, whatever
// its size: a party of 8 is seated by picking two tables that are free, not by
// finding one table with 8 seats.
export function getOccupiedTables(date: string, time: string) {
  return apiClient<RestaurantTable[]>(
    `/tables/occupied?date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}`,
  );
}

// Table positions and area names live in features/tables/floorPlan.ts.
// assignTables lives in reservationApi.ts, next to the other reservation calls.
