import type { ReactNode } from "react";
import { Navigate } from "react-router";

import { startPage, useCurrentStaff, type Role } from "@/lib/auth";

//Wraps the staff pages: not logged in -> login page, wrong role -> your own start page.
// This is only for the user experience. The backend checks the role again on every request.
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
    const me = useCurrentStaff();

    if (me.isPending) return <p className="p-6 text-muted-foreground">Henter...</p>;
    if (me.isError) return <p className="p-6 text-destructive">Kan ikke nå serveren. Prøv igen om lidt.</p>;
    if (!me.data) return <Navigate to="/login" replace />;
    if (!roles.includes(me.data.role)) return <Navigate to={startPage[me.data.role]} replace />;

    return children;
}
