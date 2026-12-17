import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient, sendJson } from "@/lib/api-client";
import type { Role } from "@/lib/session";
import type { MenuItem, Station } from "@/features/menu/types";
import { menuKeys } from "@/features/menu/hooks";

// Everything the manager's pages talk to. Types mirror the Java records.

// --- Staff (StaffController) ---

export type StaffMember = {
  staffId: number;
  staffNumber: string;
  name: string;
  role: Role;
  active: boolean;
  hasPassword: boolean; // the hash itself is never sent
};

export type NewStaff = { name: string; role: Role; password: string | null };
export type StaffChanges = { name: string; role: Role; active: boolean; password: string | null };

const staffKey = ["staff"] as const;

export function useStaff() {
  return useQuery({ queryKey: staffKey, queryFn: () => apiClient<StaffMember[]>("/staff") });
}

export function useCreateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: NewStaff) => sendJson<StaffMember>("/staff", "POST", data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: staffKey }),
  });
}

export function useUpdateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: StaffChanges }) => sendJson<StaffMember>(`/staff/${id}`, "PUT", data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: staffKey }),
  });
}

// --- Menu (MenuItemController) ---

// The fields the manager can edit (MenuItemRequest in MenuDtos.java)
export type MenuItemInput = {
  dishNumber: string | null;
  name: string;
  price: number;
  category: string;
  dishDescription: string | null;
  station: Station;
};

// After any change, the waiters' menu (same query key) is fetched again too,
// so a new price or a sold-out dish shows up on the iPads (C.3 "done when").
function useMenuMutation<Vars>(mutationFn: (vars: Vars) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: menuKeys.all }),
  });
}

export const useAddDish = () => useMenuMutation((data: MenuItemInput) => sendJson<MenuItem>("/menu", "POST", data));

export const useUpdateDish = () =>
  useMenuMutation(({ id, data }: { id: number; data: MenuItemInput }) => sendJson<MenuItem>(`/menu/${id}`, "PUT", data));

export const useSetOutOfStock = () =>
  useMenuMutation(({ id, outOfStock }: { id: number; outOfStock: boolean }) =>
    sendJson<MenuItem>(`/menu/${id}/out-of-stock`, "PUT", { outOfStock }),
  );

// DELETE hides the dish (it stays in the database for old orders and the statistics)
export const useRemoveDish = () => useMenuMutation((id: number) => apiClient<void>(`/menu/${id}`, { method: "DELETE" }));

// --- Statistics (StatisticsController) ---

export type Statistics = {
  from: string;
  to: string;
  orders: number;
  closedOrders: number;
  revenue: number;
  dishes: number;
  averagePerOrder: number;
  perDay: { date: string; orders: number; revenue: number }[];
  perHour: { hour: number; orders: number }[];
  topDishes: { name: string; dishNumber: string | null; quantity: number; revenue: number }[];
};

export function useStatistics(from: string, to: string) {
  return useQuery({
    queryKey: ["statistics", from, to],
    queryFn: () => apiClient<Statistics>(`/statistics?from=${from}&to=${to}`),
    enabled: Boolean(from && to),
    placeholderData: (previous) => previous, // keep the old numbers on screen while the new period loads
  });
}
