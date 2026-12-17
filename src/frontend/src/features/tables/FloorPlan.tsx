import { useId, useMemo, useState } from "react";

import { CHAIR, chairPositions, tableSize, type Area, type Landmark } from "./tableLayout";

// What a table looks like right now. The page decides this from its own data
// (open orders, reservations, free tables) and the plan only draws it.
export type TableState =
  | { kind: "free" }
  | { kind: "occupied"; label: string }   // has an open order, e.g. "3 retter"
  | { kind: "seated"; label: string }     // guests have arrived, no order yet
  | { kind: "reserved"; label: string }   // booked today, not arrived yet, e.g. "19:00"
  | { kind: "chosen" }                    // picked in the "Placér gæster" dialog
  | { kind: "unavailable" };              // not free for the chosen time slot (dialog only)

type Props = {
  area: Area;
  seats: Map<number, number>;            // tableNumber -> seats, from GET /api/tables
  stateOf: (tableNumber: number) => TableState;
  onTableClick?: (tableNumber: number) => void;
  // Size of the biggest area (from commonFrame). Every area is drawn in a box this big, so a
  // table is the same size on every tab: a small area isn't blown up and a big one isn't shrunk.
  frame?: { width: number; height: number };
  className?: string;
};

// Colours. Olive and the warm greys come from the theme (index.css), so the plan matches
// the rest of the app. Amber is only used for reservations, so it never means two things.
const C = {
  floor: "var(--card)",
  line: "var(--border)",
  ink: "var(--foreground)",
  muted: "var(--muted-foreground)",
  olive: "var(--primary)",
  onOlive: "var(--primary-foreground)",
  amber: "oklch(0.68 0.14 70)",
  amberSoft: "oklch(0.97 0.035 85)",
  wall: "oklch(0.36 0.02 40)",
  chair: "oklch(0.76 0.02 60)", // darker than the border, so the chairs stand out from the floor
};

const PADDING = 0.7; // plan units around the outermost table or wall

// The restaurant seen from above. Scales to fill whatever box it is put in, so the same
// component is used full-screen on the waiter's tables page and inside the seating dialog.
export default function FloorPlan({ area, seats, stateOf, onTableClick, frame, className }: Props) {
  const hatchId = useId(); // unique per plan, in case two plans are on the page
  const [focused, setFocused] = useState<number | null>(null); // keyboard focus ring

  // Only tables that exist in the database are drawn. A number in tableLayout.ts that the
  // database doesn't know would otherwise be a table you can tap but never order on.
  const tables = area.tables.filter((t) => seats.has(t.tableNumber));
  const box = useMemo(() => centredIn(bounds(area, seats), frame), [area, seats, frame]);

  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      preserveAspectRatio="xMidYMid meet"
      className={className}
      role="group"
      aria-label={`Bordplan: ${area.name}`}
    >
      <defs>
        {/* Diagonal lines for tables that can't be chosen */}
        <pattern id={hatchId} width="0.3" height="0.3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="0.3" stroke={C.line} strokeWidth="0.1" />
        </pattern>
      </defs>

      {/* Room first, so the tables are always drawn on top */}
      {area.landmarks.map((l, i) => (
        <LandmarkShape key={i} landmark={l} />
      ))}

      {tables.map((t) => {
        const tableSeats = seats.get(t.tableNumber)!;
        const state = stateOf(t.tableNumber);
        const clickable = !!onTableClick && state.kind !== "unavailable";
        return (
          <TableShape
            key={t.tableNumber}
            tableNumber={t.tableNumber}
            seats={tableSeats}
            x={t.x}
            y={t.y}
            orientation={t.orientation}
            state={state}
            hatch={`url(#${hatchId})`}
            focused={focused === t.tableNumber}
            onClick={clickable ? () => onTableClick!(t.tableNumber) : undefined}
            onFocusChange={(isFocused) => setFocused(isFocused ? t.tableNumber : null)}
          />
        );
      })}
    </svg>
  );
}

// --- One table with its chairs ---

function TableShape(props: {
  tableNumber: number;
  seats: number;
  x: number;
  y: number;
  orientation?: "vertical" | "horizontal";
  state: TableState;
  hatch: string;
  focused: boolean;
  onClick?: () => void;
  onFocusChange: (focused: boolean) => void;
}) {
  const { tableNumber, seats, x, y, orientation, state, hatch, focused, onClick, onFocusChange } = props;
  const { width, height } = tableSize(seats, orientation);
  const chairs = chairPositions(seats, orientation);
  const style = look(state);
  const label = "label" in state ? state.label : state.kind === "chosen" ? "Valgt" : null;

  // All tables are the same size, so all numbers are too. Three-digit numbers (101-104)
  // are a little smaller, so they still fit inside the table.
  const numberSize = Math.min(width, height) * (tableNumber >= 100 ? 0.34 : 0.42);
  // The status line shrinks if it is long ("Ankommet"), so it never spills out of the table
  const labelSize = label ? Math.min(0.34, (width * 0.8) / (label.length * 0.56)) : 0;
  const numberY = label ? -labelSize * 0.75 : 0;
  const labelY = numberY + numberSize * 0.55 + labelSize * 0.75;

  // Hit area: the table plus its chairs, so a thumb that lands on a chair still counts
  const reach = CHAIR.gap + CHAIR.depth;
  const hit = { w: width + (orientation === "horizontal" ? 0 : reach * 2), h: height + (orientation === "horizontal" ? reach * 2 : 0) };

  return (
    <g
      transform={`translate(${x} ${y})`}
      role={onClick ? "button" : "img"}
      tabIndex={onClick ? 0 : undefined}
      aria-label={describe(tableNumber, seats, state)}
      aria-pressed={state.kind === "chosen" ? true : undefined}
      aria-disabled={state.kind === "unavailable" ? true : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      // Ring only for keyboard focus, not after a tap
      onFocus={(e) => onFocusChange(e.currentTarget.matches(":focus-visible"))}
      onBlur={() => onFocusChange(false)}
      className={onClick ? "cursor-pointer outline-none [&:active>.top]:opacity-85" : "outline-none"}
    >
      <rect x={-hit.w / 2 - 0.1} y={-hit.h / 2 - 0.1} width={hit.w + 0.2} height={hit.h + 0.2} fill="transparent" />

      {/* Chairs: chairs on the left/right sides stand upright, chairs on top/bottom lie flat */}
      {chairs.map((c, i) => {
        const w = c.along === "y" ? CHAIR.depth : c.length;
        const h = c.along === "y" ? c.length : CHAIR.depth;
        return (
          <rect key={i} x={c.x - w / 2} y={c.y - h / 2} width={w} height={h} rx={0.08} fill={style.chair} />
        );
      })}

      {focused && (
        <rect x={-width / 2 - 0.14} y={-height / 2 - 0.14} width={width + 0.28} height={height + 0.28}
          rx={0.22} fill="none" stroke="var(--ring)" strokeWidth={0.07} />
      )}

      <rect
        className="top transition-[fill,stroke] duration-200"
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        rx={0.14}
        fill={style.fill}
        stroke={style.stroke}
        strokeWidth={style.strokeWidth}
        strokeDasharray={state.kind === "reserved" ? "0.18 0.1" : undefined}
      />
      {state.kind === "unavailable" && (
        <rect x={-width / 2} y={-height / 2} width={width} height={height} rx={0.14} fill={hatch} />
      )}

      <text
        y={numberY}
        textAnchor="middle"
        dominantBaseline="central"
        className="font-heading"
        fontSize={numberSize}
        fontWeight={500}
        fill={style.number}
      >
        {tableNumber}
      </text>

      {/* Seats at a glance: a small badge on the table's corner, so nobody has to count chairs.
          On sideways tables the top chair sits in the middle, so the badge moves a bit further out */}
      <SeatBadge seats={seats} x={width / 2 - (orientation === "horizontal" ? 0.4 : 0.45)} y={-height / 2} muted={state.kind === "unavailable"} />

      {label && (
        <text y={labelY} textAnchor="middle" dominantBaseline="central" fontSize={labelSize} fontWeight={600} fill={style.label}>
          {label}
        </text>
      )}
    </g>
  );
}

// "👤 4" on the table's top-right corner. A person icon next to the number makes it read as
// seats, so it is never mistaken for the table number, which is big and in the middle.
// It keeps a white background on every table, so it is just as easy to read on a green one.
function SeatBadge({ seats, x, y, muted }: { seats: number; x: number; y: number; muted?: boolean }) {
  const w = 1.0, h = 0.52;
  const ink = muted ? C.muted : C.ink;
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill="var(--card)" stroke="oklch(0.8 0.015 60)" strokeWidth={0.035} />
      {/* Person: head and shoulders */}
      <g transform="translate(-0.22 0) scale(1.2)" fill={ink}>
        <circle cx={0} cy={-0.065} r={0.06} />
        <path d="M-0.12 0.13 a0.12 0.1 0 0 1 0.24 0 z" />
      </g>
      <text x={0.12} y={0.01} textAnchor="middle" dominantBaseline="central" fontSize={0.36} fontWeight={700} fill={ink}>
        {seats}
      </text>
    </g>
  );
}

// How each state is painted. Kept in one place, so the legend (PlanLegend) can't drift from it.
function look(state: TableState) {
  switch (state.kind) {
    case "occupied":
    case "chosen":
      return { fill: C.olive, stroke: C.olive, strokeWidth: 0.04, chair: "color-mix(in oklch, var(--primary) 45%, transparent)", number: C.onOlive, label: C.onOlive };
    case "seated":
      return { fill: "color-mix(in oklch, var(--primary) 14%, var(--card))", stroke: C.olive, strokeWidth: 0.06, chair: "color-mix(in oklch, var(--primary) 35%, transparent)", number: C.ink, label: C.olive };
    case "reserved":
      return { fill: C.amberSoft, stroke: C.amber, strokeWidth: 0.07, chair: C.chair, number: C.ink, label: "oklch(0.5 0.12 65)" };
    case "unavailable":
      return { fill: "var(--muted)", stroke: C.line, strokeWidth: 0.04, chair: C.line, number: C.muted, label: C.muted };
    default:
      return { fill: C.floor, stroke: "oklch(0.82 0.015 60)", strokeWidth: 0.05, chair: C.chair, number: C.ink, label: C.muted };
  }
}

// What a screen reader says for the table, e.g. "Bord 12, 4 pladser, åben ordre, 3 retter"
function describe(tableNumber: number, seats: number, state: TableState) {
  const base = `Bord ${tableNumber}, ${seats} pladser`;
  switch (state.kind) {
    case "occupied": return `${base}, åben ordre, ${state.label}`;
    case "seated": return `${base}, gæsterne er ankommet`;
    case "reserved": return `${base}, reserveret ${state.label}`;
    case "chosen": return `${base}, valgt`;
    case "unavailable": return `${base}, ikke ledig`;
    default: return `${base}, ledig`;
  }
}

// --- Walls, doors and the rest of the room ---

function LandmarkShape({ landmark: l }: { landmark: Landmark }) {
  switch (l.kind) {
    case "wall":
      return <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={C.wall} strokeWidth={0.16} strokeLinecap="round" />;
    case "zone":
      return <rect x={l.x} y={l.y} width={l.width} height={l.height} rx={0.3} fill="oklch(0.975 0.008 60)" stroke={C.line} strokeWidth={0.05} />;
    case "fence":
      return <rect x={l.x} y={l.y} width={l.width} height={l.height} rx={0.3} fill="none" stroke={C.line} strokeWidth={0.07} strokeDasharray="0.35 0.18" />;
    case "wc":
      return (
        <g>
          <rect x={l.x} y={l.y} width={l.width} height={l.height} rx={0.12} fill="var(--muted)" stroke={C.line} strokeWidth={0.05} />
          <text x={l.x + l.width / 2} y={l.y + l.height / 2} textAnchor="middle" dominantBaseline="central" fontSize={0.3} fontWeight={600} fill={C.muted}>WC</text>
        </g>
      );
    case "plant":
      return (
        <g fill="oklch(0.72 0.06 140)" opacity={0.55}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle key={deg} cx={l.x + 0.22 * Math.cos((deg * Math.PI) / 180)} cy={l.y + 0.22 * Math.sin((deg * Math.PI) / 180)} r={0.24} />
          ))}
        </g>
      );
    case "door": {
      // A gap in the wall (thick line) with an arrow showing the way in, and a small label
      const rot = { down: 0, left: 90, up: 180, right: 270 }[l.direction];
      return (
        <g transform={`translate(${l.x} ${l.y}) rotate(${rot})`}>
          <line x1={-0.6} y1={0} x2={0.6} y2={0} stroke={C.wall} strokeWidth={0.12} strokeLinecap="round" />
          <path d="M0 0.3 V1.1 M-0.22 0.85 L0 1.1 L0.22 0.85" fill="none" stroke={C.muted} strokeWidth={0.08} strokeLinecap="round" strokeLinejoin="round" />
          <text y={-0.38} textAnchor="middle" dominantBaseline="central" fontSize={0.26} fill={C.muted}
            transform={`rotate(${-rot} 0 -0.38)`}>Dør</text>
        </g>
      );
    }
  }
}

// --- Fitting the drawing to the screen ---

// The smallest box that holds every table (with chairs) and landmark, plus a margin.
// commonFrame then makes every area's box as big as the largest one, so the scale is the same on every tab.
function bounds(area: Area, seats: Map<number, number>) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const add = (x1: number, y1: number, x2: number, y2: number) => {
    minX = Math.min(minX, x1); minY = Math.min(minY, y1);
    maxX = Math.max(maxX, x2); maxY = Math.max(maxY, y2);
  };
  const reach = CHAIR.gap + CHAIR.depth;
  for (const t of area.tables) {
    const s = seats.get(t.tableNumber);
    if (s === undefined) continue;
    const { width, height } = tableSize(s, t.orientation);
    add(t.x - width / 2 - reach, t.y - height / 2 - reach - 0.1, t.x + width / 2 + reach, t.y + height / 2 + reach + 0.5);
  }
  for (const l of area.landmarks) {
    if (l.kind === "wall") add(Math.min(l.x1, l.x2), Math.min(l.y1, l.y2), Math.max(l.x1, l.x2), Math.max(l.y1, l.y2));
    else if (l.kind === "plant") add(l.x - 0.5, l.y - 0.5, l.x + 0.5, l.y + 0.5);
    else if (l.kind === "door") add(l.x - 1.2, l.y - 1.2, l.x + 1.2, l.y + 1.2);
    else add(l.x, l.y, l.x + l.width, l.y + l.height);
  }
  if (minX === Infinity) return { x: 0, y: 0, width: 10, height: 6 }; // empty area
  return { x: minX - PADDING, y: minY - PADDING, width: maxX - minX + PADDING * 2, height: maxY - minY + PADDING * 2 };
}

// The same scale on every tab: the area's own box, grown to the common frame around its centre
function centredIn(box: { x: number; y: number; width: number; height: number }, frame?: { width: number; height: number }) {
  if (!frame) return box;
  const width = Math.max(box.width, frame.width);
  const height = Math.max(box.height, frame.height);
  return { x: box.x + box.width / 2 - width / 2, y: box.y + box.height / 2 - height / 2, width, height };
}

// The width of the widest area and the height of the tallest one
export function commonFrame(areas: Area[], seats: Map<number, number>) {
  const boxes = areas.map((a) => bounds(a, seats));
  return { width: Math.max(...boxes.map((b) => b.width)), height: Math.max(...boxes.map((b) => b.height)) };
}

// --- Legend ---

// The colour key under the plan. Uses the same look() as the tables, so they always match.
export function PlanLegend({ kinds }: { kinds: TableState["kind"][] }) {
  const names: Record<TableState["kind"], string> = {
    free: "Ledig",
    occupied: "Åben ordre",
    seated: "Ankommet",
    reserved: "Reserveret i dag",
    chosen: "Valgt",
    unavailable: "Optaget i tidsrummet",
  };
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
      {/* Explains the "👤 4" badge on each table */}
      <li className="flex items-center gap-2">
        <svg viewBox="-0.54 -0.3 1.08 0.6" className="h-5 w-9" aria-hidden>
          <SeatBadge seats={4} x={0} y={0} />
        </svg>
        Antal pladser
      </li>
      {kinds.map((kind) => {
        const s = look({ kind } as TableState);
        return (
          <li key={kind} className="flex items-center gap-2">
            <svg viewBox="0 0 1 1" className="size-4" aria-hidden>
              <rect x="0.08" y="0.08" width="0.84" height="0.84" rx="0.18" fill={s.fill} stroke={s.stroke}
                strokeWidth={Math.max(0.08, s.strokeWidth * 1.4)} strokeDasharray={kind === "reserved" ? "0.2 0.1" : undefined} />
            </svg>
            {names[kind]}
          </li>
        );
      })}
    </ul>
  );
}