import { useQuery } from "@tanstack/react-query";

import { ApiError, apiClient, sendJson } from "@/lib/api-client";

export type Role = "MANAGER" | "WAITER" | "KITCHEN";

// The logged-in staff member, as returned by /api/auth/login and /api/auth/me
export type CurrentStaff = {
    staffId: number;
    staffNumber: string;
    name: string;
    role: Role;
};

// Same text as AuthController.PASSWORD_REQUIRED: the backend says "this person needs a password"
export const PASSWORD_REQUIRED = "Skriv din adgangskode";

// Where each role lands after logging in. MANAGER goes to /waiter until /admin exists
export const startPage: Record<Role, string> = {
    WAITER: "/waiter",
    KITCHEN: "/kitchen",
    MANAGER: "/waiter",
};

export function login(staffNumber: string, password?: string) {
    return sendJson<CurrentStaff>("/auth/login", "POST", { staffNumber, password: password || null});
}

export function logout() {
    return apiClient<void>("/auth/logout", { method: "POST" });
}

// Who is logged in on this device? null = nobody
// Checked again every minute, so an expired session sends the iPad back to the login page
export function useCurrentStaff() {
    return useQuery({
        queryKey: ["auth", "me"],
        queryFn: async (): Promise<CurrentStaff | null> => {
            try {
                return await apiClient<CurrentStaff>("/auth/me");
            } catch (error) {
                if (error instanceof ApiError && error.status === 401) return null; // not logged in
                throw error; // server down etc.
            }
        },
        refetchInterval: 60_000,
        retry: false,
    });
}