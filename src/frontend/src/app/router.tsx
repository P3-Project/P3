import { createBrowserRouter, Navigate } from "react-router";

import { RequireRole } from "@/app/RequireRole";
import { StaffLayout } from "@/components/layout/StaffLayout";

import LogInPage from "@/pages/admin/LogIn";
import TablesPage from "@/pages/waiter/TablesPage";
import TableOrderPage from "@/pages/waiter/TableOrderPage";
import OrderHistory from "@/pages/waiter/OrderHistory";
import Reservation from "@/pages/reservation/Reservation";
import OverviewScreen from "@/pages/kitchen/OverviewScreen";
import PizzaScreen from "@/pages/kitchen/PizzaScreen";
import GrillScreen from "@/pages/kitchen/GrillScreen";
import StatisticsPage from "@/pages/manager/StatisticsPage";
import MenuAdminPage from "@/pages/manager/MenuAdminPage";
import StaffPage from "@/pages/manager/StaffPage";
import NotFound from "@/pages/NotFound";

// The system is staff-only (decided after the second interview with PPSH):
// there is no customer site, so the app opens on the login page.
// RequireRole: each area is only shown to the roles that use it (Table 7.2).
export const router = createBrowserRouter([
    { path: "/", element: <LogInPage /> },                  // "/" = login
    { path: "/login", element: <Navigate to="/" replace /> }, // old links and bookmarks still work

    {
        // Waiter: tablet. The manager has the same access as a waiter.
        path: "/waiter",
        element: (
            <RequireRole roles={["WAITER", "MANAGER"]}>
                <StaffLayout title="Tjener" />
            </RequireRole>
        ),
        children: [
            { index: true, element: <TablesPage />, handle: { fullBleed: true } },              // "/waiter"
            { path: "reservations", element: <Reservation /> },                                 // "/waiter/reservations"
            { path: "history", element: <OrderHistory /> },                                     // "/waiter/history"
            { path: ":tableNumber", element: <TableOrderPage />, handle: { fullBleed: true } }, // "/waiter/5"
        ],
    },
    {
        // Kitchen: tablet. The manager can look at the kitchen screens too.
        path: "/kitchen",
        element: (
            <RequireRole roles={["KITCHEN", "MANAGER"]}>
                <StaffLayout title="Køkken" />
            </RequireRole>
        ),
        children: [
            { index: true, element: <Navigate to="overview" replace /> },
            { path: "overview", element: <OverviewScreen /> },
            { path: "pizza", element: <PizzaScreen /> },
            { path: "grill", element: <GrillScreen /> },
        ],
    },
    {
        // Manager (owner): PC or iPad. Statistics (C.4), menu (C.3) and staff.
        path: "/manager",
        element: (
            <RequireRole roles={["MANAGER"]}>
                <StaffLayout title="Leder" />
            </RequireRole>
        ),
        children: [
            { index: true, element: <Navigate to="statistics" replace /> },
            { path: "statistics", element: <StatisticsPage /> }, // "/manager/statistics"
            { path: "menu", element: <MenuAdminPage /> },        // "/manager/menu"
            { path: "staff", element: <StaffPage /> },           // "/manager/staff"
        ],
    },

    { path: "*", element: <NotFound /> },
]);
