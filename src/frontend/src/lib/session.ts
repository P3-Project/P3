import { useSyncExternalStore } from "react";

// Who is logged in on this iPad/PC. Kept in localStorage, so a reload doesn't log you out.
//
// NOTE: this is only used to show the right screens and to record who did what.
// It is NOT security: the backend endpoints are still open (Section 13.5.1).

export type Role = "MANAGER" | "WAITER" | "KITCHEN";

export type LoggedInStaff = {
  staffId: number;
  staffNumber: string;
  name: string;
  role: Role;
};

const KEY = "ppsh.staff";

// The first screen for each role after login
export const startPage: Record<Role, string> = {
  WAITER: "/waiter",
  KITCHEN: "/kitchen",
  MANAGER: "/manager",
};

// Everyone who listens (useSession) is told when someone logs in or out
const listeners = new Set<() => void>();
let cached: LoggedInStaff | null | undefined; // undefined = not read yet

function read(): LoggedInStaff | null {
  if (cached === undefined) {
    try {
      const raw = localStorage.getItem(KEY);
      cached = raw ? (JSON.parse(raw) as LoggedInStaff) : null;
    } catch {
      cached = null; // private mode or broken data: just treat it as logged out
    }
  }
  return cached;
}

function write(staff: LoggedInStaff | null) {
  cached = staff;
  try {
    if (staff) localStorage.setItem(KEY, JSON.stringify(staff));
    else localStorage.removeItem(KEY);
  } catch {
    // storage not available: the login still works until the page is reloaded
  }
  listeners.forEach((listener) => listener());
}

export const logIn = (staff: LoggedInStaff) => write(staff);
export const logOut = () => write(null);

// For code outside React, e.g. the API call that creates an order
export function currentStaff(): LoggedInStaff | null {
  return read();
}

// For components: re-renders when someone logs in or out
export function useSession(): LoggedInStaff | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
  );
}
