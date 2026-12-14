import { FEATURES, type Box } from "./floorPlan";

// Things on the floor that are not tables. Drawn behind the tables and not
// clickable, so they are scenery a waiter reads past rather than taps.

type Props = { area: string; box: Box; cell: number };

// A flight of stairs seen head on: steps stacked from the top down, each one
// wider than the one above, the way a staircase looks when you walk up to it.
// Flat tones rather than a gradient, which turns to mush at this size.
// A plant seen from above: a mass of leaves, built from overlapping discs so
// the edge comes out ragged rather than a clean circle. Darker around the
// outside, lighter in the middle, the way a canopy catches the light.
const CANOPY_OUTER: [number, number, number][] = [
  [30, 38, 18], [46, 26, 20], [66, 32, 17], [76, 50, 19],
  [68, 70, 18], [48, 78, 20], [30, 66, 17], [22, 50, 16],
];
const CANOPY_INNER: [number, number, number][] = [
  [42, 44, 15], [58, 42, 14], [52, 58, 15], [38, 56, 12], [62, 58, 11],
];

// A way in: the threshold across the wall, and an arrow showing which way you
// walk through it. Drawn pointing down, then turned to whichever way it faces.
const FACING_DEGREES = { down: 0, left: 90, up: 180, right: 270 } as const;

const STEPS = [
  { x: 30, w: 40, y: 16, tone: "fill-muted-foreground/25" },
  { x: 20, w: 60, y: 38, tone: "fill-muted-foreground/30" },
  { x: 10, w: 80, y: 60, tone: "fill-muted-foreground/35" },
  { x: 2, w: 96, y: 82, tone: "fill-muted-foreground/40" },
];

export default function PlanFeatures({ area, box, cell }: Props) {
  if (cell <= 0) return null;

  return (
    <>
      {FEATURES.filter((f) => f.area === area).map((f, i) =>
        f.kind === "room" ? (
          <div
            key={`room-${i}`}
            className="pointer-events-none absolute flex items-end justify-center rounded-sm border-2 border-muted-foreground/30"
            style={{
              left: (f.x - box.x) * cell,
              top: (f.y - box.y) * cell,
              width: f.w * cell,
              height: f.h * cell,
            }}
          >
            {f.label && (
              <span
                className="mb-0.5 font-medium tracking-wide text-muted-foreground/70"
                style={{ fontSize: Math.max(8, cell * 0.55) }}
              >
                {f.label}
              </span>
            )}
          </div>
        ) : (
        <svg
          key={`${f.kind}-${i}`}
          className="pointer-events-none absolute"
          style={{
            left: (f.x - box.x) * cell,
            top: (f.y - box.y) * cell,
            width: f.w * cell,
            height: f.h * cell,
          }}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {f.kind === "stairs" &&
            STEPS.map((s) => (
              <rect key={s.y} x={s.x} y={s.y} width={s.w} height={14} rx={5} className={s.tone} />
            ))}

          {/* A wall fills its whole box, so its length is set by the feature
              and not by anything in here. */}
          {f.kind === "wall" && (
            <rect x="0" y="0" width="100" height="100" className="fill-foreground/85" />
          )}

          {f.kind === "entrance" && (
            <g transform={`rotate(${FACING_DEGREES[f.facing ?? "down"]} 50 50)`}>
              <rect x="24" y="6" width="52" height="4.2" rx="2.1" className="fill-muted-foreground" />
              <rect x="47.3" y="28" width="5.4" height="34" rx="2" className="fill-muted-foreground" />
              <polygon points="39.5,58 60.5,58 50,88" className="fill-muted-foreground" />
            </g>
          )}

          {f.kind === "plant" && (
            <>
              {CANOPY_OUTER.map(([cx, cy, r]) => (
                <circle key={`o${cx}-${cy}`} cx={cx} cy={cy} r={r} className="fill-muted-foreground/25" />
              ))}
              {CANOPY_INNER.map(([cx, cy, r]) => (
                <circle key={`i${cx}-${cy}`} cx={cx} cy={cy} r={r} className="fill-muted-foreground/35" />
              ))}
            </>
          )}
        </svg>
        ),
      )}
    </>
  );
}
