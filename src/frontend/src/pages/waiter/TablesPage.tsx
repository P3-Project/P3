import { useState } from "react";
import { useNavigate } from "react-router";

import { useTables } from "@/features/tables/useTables";
import { useOpenOrders } from "@/features/orders/api";
import TableGrid from "@/features/waiter/components/TableGrid";
import TableFloorPlan from "@/features/waiter/components/TableFloorPlan";

type View = "plan" | "list";

// "/waiter": the table overview. Tapping a table opens "/waiter/<number>".
export default function TablesPage() {
  const navigate = useNavigate();
  const tables = useTables();
  const openOrders = useOpenOrders();

  // The plan shows where a table is, the list is quicker for finding one by
  // number. The choice is remembered for the shift, not across devices.
  const [view, setView] = useState<View>(() => {
    try {
      return localStorage.getItem("waiter.tableView") === "list" ? "list" : "plan";
    } catch {
      return "plan";
    }
  });

  function choose(next: View) {
    setView(next);
    try {
      localStorage.setItem("waiter.tableView", next);
    } catch {
      // A browser with storage switched off still works, it just forgets.
    }
  }

  if (tables.isPending || openOrders.isPending) {
    return <p className="p-8 text-muted-foreground">Indlæser...</p>;
  }
  if (tables.isError || openOrders.isError) {
    return <p className="p-8 text-destructive">Kunne ikke hente borde eller ordrer fra serveren.</p>;
  }

  const select = (tableNumber: number) => navigate(`/waiter/${tableNumber}`);

  const toggle = (
    <div className="inline-flex rounded-full border border-border bg-card p-0.5">
      {(["plan", "list"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => choose(v)}
          aria-pressed={view === v}
          className={`rounded-full px-4 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            view === v
              ? "bg-primary font-semibold text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {v === "plan" ? "Plan" : "Liste"}
        </button>
      ))}
    </div>
  );

  if (view === "plan") {
    return (
      <TableFloorPlan
        tables={tables.data}
        openOrders={openOrders.data}
        onSelect={select}
        toolbar={toggle}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex justify-end px-4 pt-3">{toggle}</div>
      <div className="min-h-0 flex-1">
        <TableGrid tables={tables.data} openOrders={openOrders.data} onSelect={select} />
      </div>
    </div>
  );
}
