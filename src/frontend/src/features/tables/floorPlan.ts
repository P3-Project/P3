import { useCallback, useRef, useState } from "react";
import type { RestaurantTable } from "./useTables";

// Everything the two floor plans share: the reservation picker and the waiter's
// table overview. Keeping the geometry here means a table cannot sit in one
// place on one screen and somewhere else on the other.

// The keys live in the database (see the CHECK constraint in V6); the Danish
// names are only for the screen.
export const AREA_LABELS: Record<string, string> = {
  main: "Indenfor",
  counter: "Kasseområdet",
  terrace: "Terrassen",
  entrance: "Indgangsområdet",
};
export const AREA_ORDER = ["main", "counter", "terrace", "entrance"];

// The footprint a table occupies. Same rule as the floor plan tool the group
// drew the rooms in, so the screen matches the drawing.
export function span(seats: number) {
  if (seats <= 2) return 2;
  if (seats <= 4) return 3;
  return 4;
}

// What we actually draw. A two-seater at its true footprint is too small to hit
// reliably in a narrow column, so the range is squeezed: small tables grow, big
// ones stay put. Each tile is centred on its footprint, so nothing moves.
// Measured against the real layout the closest pair still clears by 0.3 of a
// square, so these cannot be raised much further without tables touching.
export function tileSize(seats: number) {
  if (seats <= 2) return 3;
  if (seats <= 4) return 3.4;
  // A six-top is as deep as a four-top and only a little longer, so its tile
  // grows just enough for the extra length, not a whole square.
  return 3.8;
}

// Areas that actually have tables, in a fixed order so the tabs never jump.
export function areasOf(tables: RestaurantTable[]) {
  const present = new Set(tables.map((t) => t.area));
  return AREA_ORDER.filter((a) => present.has(a));
}

// Tables that stand on end in the restaurant. Four-seaters are drawn that way
// everywhere, so only the others are listed here: the six-tops 4, 10, 19 and 31,
// and the two-tops 28, 32 and 33.
//
// This belongs next to pos_x and pos_y in the database, so the drawing tool
// could set it per table. It is a hand-kept list until then.
const STANDING = new Set([4, 10, 19, 20, 28, 31, 32, 33]);

export function isVertical(tableNumber: number, seats: number) {
  return seats === 4 || STANDING.has(tableNumber);
}

// Things on the floor that are not tables. Placed by hand in the same grid
// squares the tables use, so nudging one is a matter of changing a number.
export type PlanFeature = {
  area: string;
  kind: "stairs" | "plant" | "entrance" | "wall" | "room";
  x: number;
  y: number;
  w: number;
  h: number;
  // Which way you walk through an entrance. Ignored by the other kinds.
  facing?: "up" | "down" | "left" | "right";
  // Written inside a room, e.g. "WC". Ignored by the other kinds.
  label?: string;
};

export const FEATURES: PlanFeature[] = [
  { area: "main", kind: "plant", x: 27.09, y: 9.68, w: 2, h: 2.1 },
  { area: "main", kind: "entrance", x: 22.4, y: 0.9, w: 2.36, h: 2, facing: "down" },
  { area: "main", kind: "wall", x: 25, y: 6.5, w: 0.2, h: 9.5 },
  { area: "main", kind: "room", x: 1.4, y: 7.3, w: 10.2, h: 9.2 },
  { area: "main", kind: "room", x: 6.2, y: 19, w: 1.5, h: 3, label: "WC" },
  { area: "main", kind: "entrance", x: 18, y: 21.08, w: 2.2, h: 1.75, facing: "up" },
  { area: "counter", kind: "entrance", x: 17.18, y: 9.06, w: 2.25, h: 2.53, facing: "left" },
  { area: "counter", kind: "wall", x: 15.18, y: 8.67, w: 4.82, h: 0.2 },
  { area: "terrace", kind: "entrance", x: 22.07, y: 10.75, w: 2.2, h: 2.2, facing: "up" },
  { area: "terrace", kind: "room", x: 0.23, y: 2.13, w: 29.24, h: 11.2 },
  { area: "entrance", kind: "entrance", x: 9, y: 7.3, w: 2.2, h: 2.2, facing: "up" },
];

export type Box = { x: number; y: number; cols: number; rows: number };

// Crop to what is actually in one area, so a small room is not drawn inside a
// mostly empty grid. Half a square of margin: enough for the tiles, which are
// drawn slightly larger than their footprint and stick out by a quarter square.
//
// Floor features count too. Leaving them out makes the box too small, and then
// a wall or an arrow placed past the last table is simply cut off.
const MARGIN = 0.5;
export function cropBox(placed: RestaurantTable[], feats: PlanFeature[] = []): Box {
  const lefts   = [...placed.map((t) => t.posX ?? 0), ...feats.map((f) => f.x)];
  const tops    = [...placed.map((t) => t.posY ?? 0), ...feats.map((f) => f.y)];
  const rights  = [...placed.map((t) => (t.posX ?? 0) + span(t.seats)),
                   ...feats.map((f) => f.x + f.w)];
  const bottoms = [...placed.map((t) => (t.posY ?? 0) + span(t.seats)),
                   ...feats.map((f) => f.y + f.h)];
  if (lefts.length === 0) return { x: 0, y: 0, cols: 8, rows: 6 };
  const x = Math.min(...lefts) - MARGIN;
  const y = Math.min(...tops) - MARGIN;
  return {
    x,
    y,
    cols: Math.max(...rights) - x + MARGIN,
    rows: Math.max(...bottoms) - y + MARGIN,
  };
}

// Where one tile goes, in pixels, given the square size.
export function tileBox(t: RestaurantTable, box: Box, cell: number) {
  const foot = span(t.seats);
  const size = tileSize(t.seats) * cell - 3;
  return {
    size,
    // Centred on the footprint, so a bigger tile grows outwards evenly.
    left: ((t.posX ?? 0) - box.x + foot / 2) * cell - size / 2,
    top: ((t.posY ?? 0) - box.y + foot / 2) * cell - size / 2,
  };
}

// Measures the element the plan is drawn in. Attach it to a plain box with no
// padding and no border: the size reported here is the CONTENT box, so a
// measured element with padding would hand back more room than the plan has,
// and the right-hand side would be clipped.
//
// This has to be a callback ref rather than an effect on a ref object: a screen
// usually returns early while its data loads, so the box is not in the DOM yet
// and an effect with [] deps would attach to nothing and never run again. A
// callback ref fires whenever the node appears or goes away.
export function useBoxSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const observer = useRef<ResizeObserver | null>(null);

  const ref = useCallback((node: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!node) return;
    // No measurement here on purpose. getBoundingClientRect() reports the
    // BORDER box, which disagrees with the observer's content box, and the
    // bigger first value is what gets painted. The observer below fires once
    // as soon as it starts, so nothing is lost by waiting for it.
    const ro = new ResizeObserver(([entry]) => {
      const b = entry.contentRect;
      setSize({ width: b.width, height: b.height });
    });
    ro.observe(node);
    observer.current = ro;
  }, []);

  return { ref, ...size };
}
