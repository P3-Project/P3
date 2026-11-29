import { describe, it, expect } from "vitest";
import { searchMenu } from "@/features/waiter/searchMenu";
import type { MenuItem } from "@/features/menu/types";

// A small menu that all tests use
const menu: MenuItem[] = [
  { itemId: 1, dishNumber: "1", name: "Margherita", price: 70, dishDescription: null, station: "PIZZA", outOfStock: false, category: "Pizza", prepTime: null },
  { itemId: 2, dishNumber: "24", name: "Pizza Bolognese", price: 85, dishDescription: null, station: "PIZZA", outOfStock: false, category: "Pizza", prepTime: null },
  { itemId: 3, dishNumber: "50", name: "T-Bone Steak", price: 180, dishDescription: null, station: "GRILL", outOfStock: false, category: "Steak", prepTime: null },
  { itemId: 4, dishNumber: "7", name: "Margherita Special", price: 90, dishDescription: null, station: "PIZZA", outOfStock: true, category: "Pizza", prepTime: null },
];

// Returns only the dish names, so the tests are easy to read
function names(query: string) {
  return searchMenu(menu, query).map((dish) => dish.name);
}

describe("searchMenu", () => {
  it("finds a dish by its number", () => {
    expect(names("24")).toEqual(["Pizza Bolognese"]);
  });

  it("finds a dish by the start of its name", () => {
    expect(names("marg")[0]).toBe("Margherita");
  });

  it("puts a sold-out dish last", () => {
    expect(names("marg")).toEqual(["Margherita", "Margherita Special"]);
  });

  it("returns nothing for an empty search", () => {
    expect(names("")).toEqual([]);
  });

  it("returns nothing when no dish matches", () => {
    expect(names("sushi")).toEqual([]);
  });
});