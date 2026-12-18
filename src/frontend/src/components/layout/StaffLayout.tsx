import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useMatches, useNavigate } from "react-router";
import {
    BookOpen, CalendarDays, ChartColumn, ChefHat, Flame, History, 
    LayoutGrid, LogOut, Pizza, Store, Users, UtensilsCrossed,
    type LucideIcon,
} from "lucide-react";

import { logOut, useSession, type Role } from "@/lib/session";

// The staff areas. Reservations belong to the waiters, so there is no separate section for them.
export type SectionName = "Tjener" | "Køkken" | "Leder";

type Page = { to: string; label: string; icon: LucideIcon; end?: boolean };

// One place for every staff page. The header is built from this list.
// roles: who sees the section in the switch (Table 7.2: the manager has the waiter's access too)
const sections: Record<SectionName, { base: string; icon: LucideIcon; roles: Role[]; pages: Page[] }> = {
    Tjener: {
        base: "/waiter",
        icon: UtensilsCrossed,
        roles: ["WAITER", "MANAGER"],
        pages: [
            // end: only active on exactly /waiter, not on /waiter/5 or /waiter/history
            { to: "/waiter", label: "Borde", icon: LayoutGrid, end: true },
            { to: "/waiter/reservations", label: "Reservationer", icon: CalendarDays },
            { to: "/waiter/history", label: "Ordrehistorik", icon: History },
        ],
    },
    Køkken: {
        base: "/kitchen",
        icon: ChefHat,
        roles: ["KITCHEN", "MANAGER"],
        pages: [
            { to: "/kitchen/overview", label: "Alle stationer", icon: ChefHat },
            { to: "/kitchen/pizza", label: "Pizza", icon: Pizza },
            { to: "/kitchen/grill", label: "Grill", icon: Flame },
        ],
    },
    Leder: {
        base: "/manager",
        icon: Store,
        roles: ["MANAGER"],
        pages: [
            { to: "/manager/statistics", label: "Statistik", icon: ChartColumn },
            { to: "/manager/menu", label: "Menukort", icon: BookOpen },
            { to: "/manager/staff", label: "Personale", icon: Users },
        ],
    },
};

const sectionOrder: SectionName[] = ["Tjener", "Køkken", "Leder"];

type RouteHandle = { fullBleed?: boolean } | undefined;

// The header has two levels, and they look different on purpose so they are not confused:
//   1. Section switch (Tjener / Køkken): a small segmented control, like a toggle
//   2. Pages in the section: tabs with an underline, the main navigation
// Everything is at least 40-44 px tall, so it is easy to tap on an iPad.
export function StaffLayout({ title }: { title: SectionName }) {
    const fullBleed = useMatches().some((match) => (match.handle as RouteHandle)?.fullBleed);
    const navigate = useNavigate();
    const staff = useSession();

    // Only the areas this person may use. A waiter sees no switch at all (just one area).
    const mySections = sectionOrder.filter((name) => staff && sections[name].roles.includes(staff.role));

    function handleLogOut() {
        logOut(); // forget who was logged in on this device
        navigate("/");
    }

    return (
        <div className="flex h-svh flex-col">
            <header className="shrink-0 border-b bg-card">
                <nav className="flex h-16 items-center gap-4 px-4">
                    {/* Brand: back to the first page of the current section */}
                    <Link to={sections[title].base} className="font-heading text-xl font-medium whitespace-nowrap">
                        PPSH
                    </Link>

                    {/* 1. Section switch, only when there is more than one area to choose from */}
                    {mySections.length > 1 && (
                    <div className="flex rounded-xl bg-muted p-1" role="group" aria-label="Skift område">
                        {mySections.map((name) => {
                            const section = sections[name];
                            const Icon = section.icon;
                            const isCurrent = name === title;
                            return (
                                <Link
                                    key={name}
                                    to={section.base}
                                    aria-current={isCurrent ? "true" : undefined}
                                    className={`flex h-10 items-center gap-2 rounded-lg px-3 text-sm transition ${
                                        isCurrent
                                            ? "bg-background font-medium text-foreground shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                    }`}
                                >
                                    <Icon className="size-4" />
                                    {name}
                                </Link>
                            );
                        })}
                    </div>
                    )}

                    {/* 2. Pages in the current section. self-stretch: the underline sits on the header's bottom edge */}
                    <div className="flex self-stretch">
                        {sections[title].pages.map((page) => {
                            const Icon = page.icon;
                            return (
                                <NavLink
                                    key={page.to}
                                    to={page.to}
                                    end={page.end}
                                    aria-label={page.label} // still has a name when only the icon shows
                                    className={({ isActive }) =>
                                        `flex min-w-11 items-center justify-center gap-2 border-b-2 px-4 text-sm whitespace-nowrap transition ${
                                            isActive
                                                ? "border-primary font-medium text-foreground"
                                                : "border-transparent text-muted-foreground hover:text-foreground"
                                        }`
                                    }
                                >
                                    <Icon className="size-4" />
                                    {/* On a narrow screen (iPad in portrait) only the icons are shown */}
                                    <span className="hidden lg:inline">{page.label}</span>
                                </NavLink>
                            );
                        })}
                    </div>

                    {/* Right side: the time, who is logged in, and log out */}
                    <div className="ml-auto flex items-center gap-2">
                        <Clock />
                        {staff && (
                            <span className="hidden px-2 text-sm whitespace-nowrap text-muted-foreground xl:inline">{staff.name}</span>
                        )}
                        <button
                            type="button"
                            onClick={handleLogOut}
                            aria-label="Log ud"
                            className="flex h-11 items-center gap-2 rounded-lg px-3 text-sm whitespace-nowrap text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                            <LogOut className="size-4" />
                            <span className="hidden lg:inline">Log ud</span>
                        </button>
                    </div>
                </nav>
            </header>

            <main className="min-h-0 flex-1 overflow-y-auto">
                {fullBleed ? <Outlet /> : <div className="p-6"><Outlet /></div>}
            </main>
        </div>
    );
}

// The current time, e.g. "18:59". Useful at a glance for reservations and the kitchen.
// Updates every 15 seconds, which is often enough for a clock without seconds.
function Clock() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 15_000);
        return () => clearInterval(timer); // stop the timer when the header is removed
    }, []);

    return (
        <span className="px-2 text-sm font-medium tabular-nums text-muted-foreground">
            {/* Built by hand as "18:59", the same format as the times in the reservation list
                (toLocaleTimeString("da-DK") would give "18.59") */}
            {String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}
        </span>
    );
}
