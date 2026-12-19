import { useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useRemoveDish, useSetOutOfStock, useUpdateDish } from "@/features/manager/api";
import { useMenu } from "@/features/menu/hooks";
import type { MenuItem, Station } from "@/features/menu/types";
import { formatPrice, toTitleCase } from "@/lib/format";
import MenuItemDialog from "./MenuItemDialog";

// C.3: the manager adds, edits and removes dishes. Changes show up on the waiters' iPads
// (they use the same menu query). Sold out and kitchen can be changed right in the list.
export default function MenuAdminPage() {
  const menu = useMenu();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(""); // "" = all
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);

  const dishes = menu.data ?? [];
  // Categories in menu order (first appearance), like on the printed menu
  const categories = [...new Set(dishes.map((d) => d.category))];

  const needle = search.trim().toLowerCase();
  const shown = dishes
    .filter((d) => !category || d.category === category)
    .filter((d) => !needle || d.name.toLowerCase().includes(needle) || d.dishNumber?.toLowerCase() === needle);

  const soldOut = dishes.filter((d) => d.outOfStock).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-medium">Menukort</h1>
          <p className="mt-1 text-muted-foreground">
            {dishes.length} retter{soldOut > 0 && ` · ${soldOut} udsolgt`}
          </p>
        </div>
        <Button className="h-11" onClick={() => setEditing("new")}>
          <Plus />
          Ny ret
        </Button>
      </header>

      {/* Filters in one row */}
      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-64 flex-1">
          <span className="sr-only">Søg</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Søg på navn eller nummer"
            autoCorrect="off"
            className="h-12 w-full rounded-lg border bg-card pr-3 pl-9 text-sm"
          />
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Kategori"
          className="h-12 rounded-lg border bg-card px-3 text-sm"
        >
          <option value="">Alle kategorier</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {menu.isPending && <p className="py-16 text-center text-muted-foreground">Henter menukortet...</p>}
      {menu.isError && <p className="text-destructive">Kunne ikke hente menukortet.</p>}

      {menu.data && (
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="w-16 px-4 py-3 font-medium">Nr.</th>
                <th className="px-4 py-3 font-medium">Ret</th>
                <th className="w-36 px-4 py-3 font-medium">Kategori</th>
                <th className="w-36 px-4 py-3 font-medium">Køkken</th>
                <th className="w-24 px-4 py-3 text-right font-medium">Pris</th>
                <th className="w-32 px-4 py-3 font-medium">Status</th>
                <th className="w-px px-4 py-3">
                  <span className="sr-only">Handlinger</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                    Ingen retter matcher søgningen.
                  </td>
                </tr>
              )}
              {shown.map((dish) => (
                <DishRow key={dish.itemId} dish={dish} onEdit={() => setEditing(dish)} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <MenuItemDialog dish={editing === "new" ? null : editing} categories={categories} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

// One dish. Sold out and kitchen are changed with one tap, the rest via the pencil.
function DishRow({ dish, onEdit }: { dish: MenuItem; onEdit: () => void }) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const outOfStock = useSetOutOfStock();
  const update = useUpdateDish();
  const remove = useRemoveDish();

  const busy = outOfStock.isPending || update.isPending || remove.isPending;
  const error = outOfStock.error ?? update.error ?? remove.error;

  // Change only the kitchen, every other field is sent as it is
  function changeStation(station: Station) {
    update.mutate({
      id: dish.itemId,
      data: {
        dishNumber: dish.dishNumber,
        name: dish.name,
        price: dish.price,
        category: dish.category,
        dishDescription: dish.dishDescription,
        station,
      },
    });
  }

  return (
    <>
      <tr className={`border-t align-top ${dish.outOfStock ? "bg-muted/40" : ""}`}>
        <td className="px-4 py-3 text-muted-foreground tabular-nums">{dish.dishNumber ?? "–"}</td>
        <td className="px-4 py-3">
          <p className="font-medium">{toTitleCase(dish.name)}</p>
          {dish.dishDescription && <p className="line-clamp-1 text-xs text-muted-foreground">{dish.dishDescription}</p>}
        </td>
        <td className="px-4 py-3">{dish.category}</td>
        <td className="px-4 py-2">
          <select
            value={dish.station}
            disabled={busy}
            onChange={(e) => changeStation(e.target.value as Station)}
            aria-label={`Køkken for ${dish.name}`}
            className="h-10 w-full rounded-lg border bg-background px-2"
          >
            <option value="PIZZA">Pizza</option>
            <option value="GRILL">Grill</option>
          </select>
        </td>
        <td className="px-4 py-3 text-right tabular-nums">{formatPrice(dish.price)}</td>
        <td className="px-4 py-2">
          {/* One tap: sold out tonight / back on the menu. The waiters can't add it while it's sold out. */}
          <button
            type="button"
            aria-pressed={dish.outOfStock}
            disabled={busy}
            onClick={() => outOfStock.mutate({ id: dish.itemId, outOfStock: !dish.outOfStock })}
            className={`h-10 w-full rounded-full px-3 text-sm font-medium whitespace-nowrap transition ${
              dish.outOfStock ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
            }`}
          >
            {dish.outOfStock ? "Udsolgt" : "På menuen"}
          </button>
        </td>
        <td className="px-4 py-2">
                    {confirmRemove ? (
            // Removing is permanent (there is no "restore"), so the confirmation says so,
            // and offers "Udsolgt" for the common case: the dish is only out for tonight.
            <div className="flex flex-col items-end gap-2">
              <p className="text-right text-sm">
                Fjern {toTitleCase(dish.name)} fra menukortet for altid?
                <span className="block text-muted-foreground">Er den kun udsolgt i aften, så markér den som udsolgt.</span>
              </p>
              <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                {!dish.outOfStock && (
                  <Button
                    variant="outline"
                    className="h-10"
                    disabled={busy}
                    onClick={() => {
                      outOfStock.mutate({ id: dish.itemId, outOfStock: true });
                      setConfirmRemove(false);
                    }}
                  >
                    Markér udsolgt
                  </Button>
                )}
                <Button variant="destructive" className="h-10" disabled={busy} onClick={() => remove.mutate(dish.itemId)}>
                  Fjern for altid
                </Button>
                <Button variant="ghost" className="h-10" onClick={() => setConfirmRemove(false)}>
                  Behold
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <Button size="icon" variant="outline" aria-label={`Ret ${dish.name}`} disabled={busy} onClick={onEdit}>
                <Pencil />
              </Button>
              <Button size="icon" variant="outline" aria-label={`Fjern ${dish.name}`} disabled={busy} onClick={() => setConfirmRemove(true)}>
                <Trash2 />
              </Button>
            </div>
          )}
        </td>
      </tr>
      {error && (
        <tr>
          <td colSpan={7} role="alert" className="px-4 pb-3 text-sm text-destructive">
            {error.message}
          </td>
        </tr>
      )}
    </>
  );
}
