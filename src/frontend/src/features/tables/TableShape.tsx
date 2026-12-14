// A table seen from above: the top, and a chair for every seat. Drawn in a
// 100 x 100 box and scaled by the tile around it, so it stays sharp at any size.
//
// The chairs are the point. A waiter reads "that is the six-top by the window"
// from the shape, without having to read a number off the tile.

type Rect = { x: number; y: number; w: number; h: number };

type Props = {
  seats: number;
  vertical: boolean; // long side running top to bottom
  surface: string;   // tailwind fill/stroke classes for the table top
  chair: string;     // tailwind fill class for the chairs
};

// Everything is laid out lying down first: a table wider than it is deep, with
// the chairs along the top and bottom edges. A vertical table is the same shape
// turned a quarter, which is one mirror across the diagonal.
function turn(r: Rect): Rect {
  return { x: r.y, y: r.x, w: r.h, h: r.w };
}

function lyingDown(seats: number): { top: Rect; chairs: Rect[] } {
  const up = (x: number): Rect => ({ x, y: 2, w: 22, h: 9 });
  const down = (x: number): Rect => ({ x, y: 89, w: 22, h: 9 });

  if (seats <= 2) {
    return { top: { x: 16, y: 22, w: 68, h: 56 }, chairs: [up(39), down(39)] };
  }
  if (seats <= 4) {
    return {
      top: { x: 8, y: 22, w: 84, h: 56 },
      chairs: [up(18), up(60), down(18), down(60)],
    };
  }
  // Six and up: three along each side. The top is drawn shallower here because
  // the tile itself is larger, which works out to the same depth on screen as a
  // four-top -- a six-top is the same table, just longer.
  return {
    top: { x: 9, y: 25, w: 82, h: 50 },
    chairs: [up(13), up(40), up(67), down(13), down(40), down(67)],
  };
}

export default function TableShape({ seats, vertical, surface, chair }: Props) {
  const flat = lyingDown(seats);
  const top = vertical ? turn(flat.top) : flat.top;
  const chairs = vertical ? flat.chairs.map(turn) : flat.chairs;

  return (
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true" // the button's own label already says what this is
    >
      {chairs.map((c, i) => (
        <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} rx={2} className={chair} />
      ))}
      <rect
        x={top.x}
        y={top.y}
        width={top.w}
        height={top.h}
        className={surface}
        strokeWidth={2}
      />
    </svg>
  );
}
