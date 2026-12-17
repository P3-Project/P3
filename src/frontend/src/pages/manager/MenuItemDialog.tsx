import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAddDish, useUpdateDish, type MenuItemInput } from "@/features/manager/api";
import type { MenuItem, Station } from "@/features/menu/types";

type MenuItemDialogProps = {
  dish: MenuItem | null; // null = a new dish
  categories: string[]; // existing categories, suggested while typing
  onClose: () => void;
};

const labelClass = "flex flex-col gap-2 text-sm";
const inputClass = "w-full rounded-lg border bg-background px-4 py-3 text-sm outline-none focus:border-foreground/40";

// Add or edit one dish (C.3). The backend checks the same rules again (MenuDtos.MenuItemRequest).
export default function MenuItemDialog({ dish, categories, onClose }: MenuItemDialogProps) {
  // Every field as a string, like <input> gives us, converted when saving
  const [form, setForm] = useState({
    dishNumber: dish?.dishNumber ?? "",
    name: dish?.name ?? "",
    price: dish ? String(dish.price) : "",
    category: dish?.category ?? "",
    dishDescription: dish?.dishDescription ?? "",
    station: (dish?.station ?? "PIZZA") as Station,
  });
  const [error, setError] = useState<string | null>(null);

  const add = useAddDish();
  const update = useUpdateDish();
  const saving = add.isPending || update.isPending;
  const serverError = add.error ?? update.error;

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const price = Number(form.price);
    if (!form.name.trim()) return setError("Navn er påkrævet");
    if (form.price.trim() === "" || !Number.isInteger(price) || price < 0) return setError("Prisen skal være et helt antal kroner");
    if (!form.category.trim()) return setError("Kategori er påkrævet");
    setError(null);

    const data: MenuItemInput = {
      dishNumber: form.dishNumber.trim() || null,
      name: form.name.trim(),
      price,
      category: form.category.trim(),
      dishDescription: form.dishDescription.trim() || null,
      station: form.station,
    };

    if (dish) update.mutate({ id: dish.itemId, data }, { onSuccess: onClose });
    else add.mutate(data, { onSuccess: onClose });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{dish ? "Ret ret" : "Ny ret"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid grid-cols-[6rem_1fr] gap-4">
            <label className={labelClass}>
              Nummer
              <input name="dishNumber" value={form.dishNumber} onChange={handleChange} placeholder="Fx 24" className={inputClass} />
            </label>
            <label className={labelClass}>
              Navn
              <input name="name" value={form.name} onChange={handleChange} className={inputClass} />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className={labelClass}>
              Pris (kr.)
              {/* inputMode numeric: the iPad shows the number keyboard */}
              <input name="price" inputMode="numeric" value={form.price} onChange={handleChange} className={inputClass} />
            </label>
            <label className={labelClass}>
              Kategori
              {/* list: suggests the categories that already exist, so "Pizza" isn't typed as "Pizzaer" */}
              <input name="category" list="menu-categories" value={form.category} onChange={handleChange} className={inputClass} />
              <datalist id="menu-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
          </div>

          <label className={labelClass}>
            Beskrivelse (valgfrit)
            <textarea name="dishDescription" rows={2} value={form.dishDescription} onChange={handleChange} className={inputClass} />
          </label>

          {/* Which kitchen makes it. Set here instead of guessed from the menu data (Section 13.2) */}
          <fieldset className="grid gap-2 text-sm">
            <legend className="mb-2">Køkken</legend>
            <div role="radiogroup" className="flex rounded-xl bg-muted p-1">
              {(["PIZZA", "GRILL"] as const).map((station) => (
                <button
                  key={station}
                  type="button"
                  role="radio"
                  aria-checked={form.station === station}
                  onClick={() => setForm({ ...form, station })}
                  className={`h-10 flex-1 rounded-lg text-sm transition ${
                    form.station === station ? "bg-background font-medium shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  {station === "PIZZA" ? "Pizzakøkken" : "Grillkøkken"}
                </button>
              ))}
            </div>
          </fieldset>

          {(error ?? serverError?.message) && (
            <p role="alert" className="text-sm text-destructive">
              {error ?? serverError?.message}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
              Fortryd
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Gemmer..." : dish ? "Gem ændringer" : "Tilføj ret"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
