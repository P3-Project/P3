import { Navigate } from "react-router";

import { startPage, useSession, type Role } from "@/lib/session";

// Shows the screens only to the roles that use them (Table 7.2):
//   waiter screens -> waiters and managers, kitchen -> kitchen staff and managers,
//   manager pages -> managers only.
// Not logged in -> the login page. Wrong role -> your own start page.
// This only steers the screens in the browser, it does not protect the API (Section 13.5.1).
export function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const staff = useSession();

  if (!staff) return <Navigate to="/" replace />;
  if (!roles.includes(staff.role)) return <Navigate to={startPage[staff.role]} replace />;
  return <>{children}</>;
}
