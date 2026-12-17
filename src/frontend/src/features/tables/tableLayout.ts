// The restaurant drawn from above: where each table stands, in which area, and the fixed
// things around it (walls, doors, WC). Only the PLACEMENT lives here. How many seats a table
// has comes from the database (GET /api/tables), so this file never disagrees with the backend.
//
// Coordinates are in "plan units" (roughly half a metre). x grows to the right, y grows down.
// A table's x/y is its CENTRE. The drawing is scaled to fit the screen, so the numbers only
// have to be right relative to each other.

export type Orientation =
  | "vertical"    // chairs on the left and right side (most tables)
  | "horizontal"; // chairs above and below (the small 2-seat tables by the windows)

export type PlacedTable = {
  tableNumber: number;
  x: number;
  y: number;
  orientation?: Orientation; // default "vertical"
};

export type Landmark =
  | { kind: "wall"; x1: number; y1: number; x2: number; y2: number }
  | { kind: "zone"; x: number; y: number; width: number; height: number } // a marked section of the room
  | { kind: "fence"; x: number; y: number; width: number; height: number } // the terrace border
  | { kind: "wc"; x: number; y: number; width: number; height: number }
  | { kind: "plant"; x: number; y: number }
  // A door: a short line across the opening, with an arrow pointing INTO the area
  | { kind: "door"; x: number; y: number; direction: "up" | "down" | "left" | "right" };

export type Area = {
  id: string;
  name: string; // shown on the tab, in Danish like the rest of the UI
  tables: PlacedTable[];
  landmarks: Landmark[];
};

export const FLOOR_PLAN: Area[] = [
  {
    id: "indenfor",
    name: "Indenfor",
    tables: [
      // Top row along the wall
      { tableNumber: 10, x: 8.8, y: 3.4 },
      { tableNumber: 11, x: 14.0, y: 3.0 },
      { tableNumber: 12, x: 18.6, y: 3.0 },
      { tableNumber: 13, x: 26.9, y: 3.0 },
      { tableNumber: 14, x: 30.4, y: 5.2 },
      // The section on the left
      { tableNumber: 4, x: 9.5, y: 8.2 },
      { tableNumber: 6, x: 13.3, y: 8.2 },
      { tableNumber: 3, x: 9.5, y: 11.4 },
      { tableNumber: 5, x: 13.3, y: 11.4 },
      // Middle
      { tableNumber: 24, x: 17.6, y: 8.0 },
      { tableNumber: 23, x: 17.6, y: 11.4 },
      { tableNumber: 21, x: 22.0, y: 7.6, orientation: "horizontal" },
      { tableNumber: 22, x: 22.0, y: 11.0, orientation: "horizontal" },
      // Behind the partition wall
      { tableNumber: 20, x: 26.4, y: 7.0 },
      { tableNumber: 19, x: 26.4, y: 11.2 },
      { tableNumber: 15, x: 30.4, y: 8.8 },
      { tableNumber: 16, x: 30.4, y: 12.2 },
      // Bottom row
      { tableNumber: 2, x: 9.2, y: 15.6 },
      { tableNumber: 1, x: 14.0, y: 15.6 },
      { tableNumber: 18, x: 26.4, y: 15.6 },
      { tableNumber: 17, x: 30.4, y: 15.6 },
    ],
    landmarks: [
      { kind: "zone", x: 7.5, y: 6.3, width: 7.6, height: 6.9 },
      { kind: "wall", x1: 24.2, y1: 5.6, x2: 24.2, y2: 12.8 }, // partition between 21/22 and 19/20
      { kind: "plant", x: 26.4, y: 9.1 },
      { kind: "wc", x: 11.1, y: 14.6, width: 1.0, height: 2.0 },
      { kind: "door", x: 23.0, y: 1.4, direction: "down" },
      { kind: "door", x: 20.0, y: 17.6, direction: "up" },
    ],
  },
  {
    id: "kasse",
    name: "Kasseområdet",
    tables: [
      { tableNumber: 102, x: 4.0, y: 3.0 },
      { tableNumber: 101, x: 4.0, y: 7.4 },
      { tableNumber: 104, x: 12.0, y: 3.2, orientation: "horizontal" },
      { tableNumber: 103, x: 12.0, y: 7.4 },
    ],
    landmarks: [
      { kind: "wall", x1: 9.6, y1: 10.0, x2: 15.0, y2: 10.0 },
      { kind: "door", x: 15.6, y: 11.6, direction: "left" },
    ],
  },
  {
    id: "terrassen",
    name: "Terrassen",
    tables: [
      // Back row
      { tableNumber: 33, x: 6.6, y: 4.4 },
      { tableNumber: 32, x: 11.6, y: 4.4 },
      { tableNumber: 27, x: 17.6, y: 4.8 },
      { tableNumber: 35, x: 25.4, y: 4.8 },
      { tableNumber: 25, x: 30.4, y: 4.4, orientation: "horizontal" },
      // Front row
      { tableNumber: 31, x: 4.6, y: 10.6 },
      { tableNumber: 30, x: 10.4, y: 10.8 },
      { tableNumber: 29, x: 15.6, y: 10.8 },
      { tableNumber: 28, x: 20.4, y: 11.2 },
      { tableNumber: 26, x: 30.4, y: 10.6, orientation: "horizontal" },
    ],
    landmarks: [
      { kind: "fence", x: 1.6, y: 1.6, width: 31.6, height: 11.6 },
      { kind: "door", x: 25.4, y: 13.2, direction: "up" },
    ],
  },
  {
    id: "indgang",
    name: "Indgangsområdet",
    tables: [
      { tableNumber: 40, x: 3.0, y: 3.0 },
      { tableNumber: 41, x: 7.4, y: 3.0 },
      { tableNumber: 42, x: 15.2, y: 3.0 },
    ],
    landmarks: [{ kind: "door", x: 11.3, y: 5.4, direction: "up" }],
  },
];

// --- Table geometry ---
// One place decides how big a table and its chairs are, so the plan and the hit areas agree.
//
// Every table is drawn the SAME size, whatever its number of seats. On an iPad a waiter taps
// with a thumb, and a 2-seat table that is drawn smaller is harder to hit. The number of
// seats is shown by the chairs around the table instead.

export const TABLE = { long: 2.4, short: 2.0 };
export const CHAIR = { length: 0.6, depth: 0.26, gap: 0.12 }; // gap = space between table and chair

export function tableSize(_seats: number, orientation: Orientation = "vertical") {
  return orientation === "vertical"
    ? { width: TABLE.short, height: TABLE.long }
    : { width: TABLE.long, height: TABLE.short };
}

// Centre points of the chairs, relative to the table's centre, plus how long each chair is.
// Chairs shrink a little when there are three on one side, so they never touch each other.
export function chairPositions(seats: number, orientation: Orientation = "vertical") {
  const { width, height } = tableSize(seats, orientation);
  const perSide = Math.max(1, Math.ceil(seats / 2));
  const sideLength = orientation === "vertical" ? height : width;
  const length = Math.min(CHAIR.length, (sideLength / perSide) * 0.75);
  const chairs: { x: number; y: number; along: "x" | "y"; length: number }[] = [];
  for (let side = 0; side < 2; side++) {
    // The second side gets one chair less when the number of seats is odd
    const count = side === 0 ? perSide : seats - perSide;
    for (let i = 0; i < count; i++) {
      const t = (i + 1) / (count + 1) - 0.5; // spread evenly along the side
      if (orientation === "vertical") {
        const x = (side === 0 ? -1 : 1) * (width / 2 + CHAIR.gap + CHAIR.depth / 2);
        chairs.push({ x, y: t * height, along: "y", length });
      } else {
        const y = (side === 0 ? -1 : 1) * (height / 2 + CHAIR.gap + CHAIR.depth / 2);
        chairs.push({ x: t * width, y, along: "x", length });
      }
    }
  }
  return chairs;
}

// Which area a table number belongs to (undefined = not placed on the plan yet)
export function areaOf(tableNumber: number) {
  return FLOOR_PLAN.find((a) => a.tables.some((t) => t.tableNumber === tableNumber));
}