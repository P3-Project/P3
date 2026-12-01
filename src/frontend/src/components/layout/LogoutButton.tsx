import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";

import { logout, useCurrentStaff } from "@/lib/auth";

// "Log ud" for the staff header. Shows who is logged in on this iPad.
export function LogoutButton() {
    const me = useCurrentStaff();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    async function handleLogout() {
        await logout().catch(() => {}); // even if the server is down, forget the user here
        queryClient.clear();             // no orders from the last user stay in the cache
        navigate("/login", { replace: true });
    }

    return (
        <button
            type="button"
            onClick={handleLogout}
            className="flex h-11 items-center gap-2 rounded-lg px-4 text-sm text-muted-foreground hover:bg-background/60 hover:text-foreground"
        >
            {me.data && <span>{me.data.name}</span>}
            <LogOut className="size-4" />
            Log ud
        </button>
    );
}