import { createBrowserRouter, Navigate } from "react-router";

import { CustomerLayout } from "@/components/layout/CustomerLayout";
import { StaffLayout } from "@/components/layout/StaffLayout";

import OrderHistory from "@/pages/waiter/OrderHistory";
import Reservation from "@/pages/reservation/Reservation";
import TablesPage from "@/pages/waiter/TablesPage";
import TableOrderPage from "@/pages/waiter/TableOrderPage";

import Frontpage from "@/pages/customer/Frontpage";
import Menupage from "@/pages/customer/Menupage";

import PizzaScreen from "@/pages/kitchen/PizzaScreen";
import GrillScreen from "@/pages/kitchen/GrillScreen";
import OverviewScreen from "@/pages/kitchen/OverviewScreen";

import LogInPage from "@/pages/admin/LogIn";
import NotFound from "@/pages/NotFound";
import { RequireRole } from "@/components/layout/RequireRole";

export const router = createBrowserRouter([
    {
        // Customer site: public, mobile-friendly
        path: "/",
        element: <CustomerLayout />,
        children: [
            { index: true, element: <Frontpage /> }, // "/"
            { path: "menu", element: <Menupage /> }, // "/menu"
            { path: "login", element: <LogInPage /> }, // "/login"
        ]
    },
    {
        // Waiter: tablet
        path: "/waiter",
        element: <RequireRole roles={["WAITER", "MANAGER"]}><StaffLayout title="Tjener" /></RequireRole>,
        children: [
            { index: true, element: <TablesPage />, handle: { fullBleed: true } },               // "/waiter"   
            { path: "history", element: <OrderHistory /> },                                      // "/waiter/history"
            { path: ":tableNumber", element: <TableOrderPage />, handle: { fullBleed: true } },  // "/waiter/5" {tableNumber}
            { path: "reservations", element: <Reservation /> },                                  // "/waiter/reservations"
        ],
    },
    {
        path: "/kitchen",
        element: <RequireRole roles={["KITCHEN", "MANAGER"]}><StaffLayout title="Køkken" /></RequireRole>,
        children: [
            {index: true, element: <Navigate to="overview" replace />},
            {path: "overview", element: <OverviewScreen />},
            {path: "pizza", element: <PizzaScreen />},
            {path: "grill", element: <GrillScreen />}
        ]
    },
    {
        path: "/reservation",
        element: <RequireRole roles={["WAITER", "MANAGER"]}><StaffLayout title="Reservation" /></RequireRole>,
        children: [
            { index: true, element: <Reservation />, handle: { fullBleed: true } },               // "/waiter"   
            { path: "history", element: <OrderHistory /> },                                       // "/waiter/history"
            { path: ":tableNumber", element: <TableOrderPage />, handle: { fullBleed: true } },   // "/waiter/5" {tableNumber}
            { path: "reservations", element: <Reservation /> },                                   // "/waiter/reservations"             
        ]
    },
    {
        // Owner/admin
        //path: "/admin",
        //element: <StaffLayout title="Admin"/>,
        //children: [
        //    { index: true, element: <Reservations /> },
        //    { path: "menu", element: <MenuEdit /> },
        //],
    },
    { path: "*", element: <NotFound /> },
]);