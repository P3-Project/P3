import { createBrowserRouter, Navigate } from "react-router";

import { StaffLayout } from "@/components/layout/StaffLayout";

import LogInPage from "@/pages/admin/LogIn";
import TablesPage from "@/pages/waiter/TablesPage";
import TableOrderPage from "@/pages/waiter/TableOrderPage";
import OrderHistory from "@/pages/waiter/OrderHistory";
import Reservation from "@/pages/reservation/Reservation";
import OverviewScreen from "@/pages/kitchen/OverviewScreen";
import PizzaScreen from "@/pages/kitchen/PizzaScreen";
import GrillScreen from "@/pages/kitchen/GrillScreen";
import NotFound from "@/pages/NotFound";

// The system is staff-only (decided after the second interview with PPSH):
// there is no customer site, so the app opens on the login page.
export const router = createBrowserRouter([
    { path: "/", element: <LogInPage /> },                  // "/" = login
    { path: "/login", element: <Navigate to="/" replace /> }, // old links and bookmarks still work

    {
        // Waiter: tablet
        path: "/waiter",
        element: <StaffLayout title="Tjener" />,
        children: [
            { index: true, element: <TablesPage />, handle: { fullBleed: true } },              // "/waiter"
            { path: "reservations", element: <Reservation /> },                                 // "/waiter/reservations"
            { path: "history", element: <OrderHistory /> },                                     // "/waiter/history"
            { path: ":tableNumber", element: <TableOrderPage />, handle: { fullBleed: true } }, // "/waiter/5"
        ],
    },
    {
        // Kitchen: tablet
        path: "/kitchen",
        element: <StaffLayout title="Køkken" />,
        children: [
            { index: true, element: <Navigate to="overview" replace /> },
            { path: "overview", element: <OverviewScreen /> },
            { path: "pizza", element: <PizzaScreen /> },
            { path: "grill", element: <GrillScreen /> },
        ],
    },

    { path: "*", element: <NotFound /> },
]);