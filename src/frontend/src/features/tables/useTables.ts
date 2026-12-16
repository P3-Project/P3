import { useQuery } from "@tanstack/react-query";

export type RestaurantTable = {
    tableNumber: number;
    seats: number;
    // Where the table stands, filled in by migration V6. 'area' keeps the rooms
    // apart; posX and posY are grid squares on that room's floor plan. They only
    // compare within one area: a table in the main room and one on the terrace
    // are never neighbours, whatever their coordinates say.
    area: string;
    posX: number | null;
    posY: number | null;
};

export function useTables(){
    return useQuery({
        queryKey: ["tables"], // different cache name than "dishes"
        queryFn: async (): Promise<RestaurantTable[]> =>{
            const res = await fetch("/api/tables"); // through the Vite proxy to Spring
            if (!res.ok) throw new Error("Kunne ikke hente bordene");
            return res.json();
        },
    });
}
