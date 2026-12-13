import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  assignTables,
  cancelReservation,
  getFreeTables,
  getUpcomingReservations,
  markArrived,
  markLeft,
  markNoShow,
  updateReservation,
  type NewReservation,
  type Reservation,
} from "./reservationApi";

// Today's guests that are still expected or sitting now.
// Refreshed every 30 seconds, so a reservation made on another iPad shows up by itself.
export function useUpcomingReservations(date: string) {
  return useQuery({
    queryKey: ["reservations", date, "upcoming"],
    queryFn: () => getUpcomingReservations(date),
    refetchInterval: 30_000,
  });
}

// Free tables for one reservation. Only fetched while the "Placér gæster" dialog is open.
export function useFreeTables(reservation: Reservation, enabled: boolean) {
  return useQuery({
    queryKey: ["tables", "available", reservation.reservationId],
    queryFn: () => getFreeTables(reservation),
    enabled,
    staleTime: 0, // always ask again: another waiter may just have taken a table
  });
}

// Shared setup for every change: afterwards, fetch the reservation lists and the tables again,
// so the list on the right and the free tables always show what the server has.
function useReservationMutation<Vars>(mutationFn: (vars: Vars) => Promise<Reservation>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
      queryClient.invalidateQueries({ queryKey: ["tables"] });
    },
  });
}

export const useUpdateReservation = () =>
  useReservationMutation(({ id, data }: { id: number; data: NewReservation }) => updateReservation(id, data));

export const useCancelReservation = () => useReservationMutation((id: number) => cancelReservation(id));

export const useMarkLeft = () => useReservationMutation((id: number) => markLeft(id));

export const useMarkNoShow = () => useReservationMutation((id: number) => markNoShow(id));

export const useMarkArrived = () => useReservationMutation((id: number) => markArrived(id));

// Seat the guests: give them the chosen tables, and if they are here now, mark them as arrived.
// Two calls in a row, because the backend keeps them as two separate steps (M.8):
// a table can also be kept for guests who have not arrived yet.
export const useSeatGuests = () =>
  useReservationMutation(async ({ id, tables, arrivedNow }: { id: number; tables: number[]; arrivedNow: boolean }) => {
    const withTables = await assignTables(id, tables);
    return arrivedNow ? markArrived(id) : withTables;
  });