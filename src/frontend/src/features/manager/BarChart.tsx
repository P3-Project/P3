import { useState } from "react";

// A simple vertical bar chart in plain HTML (no chart library needed).
// One series, one colour (the theme's primary), so no legend.
// Hover or tap a bar to see its exact value; "Vis som tabel" shows all numbers as text.

export type Bar = {
  key: string;
  label: string; // under the bar, e.g. "13/12" or "19"
  value: number;
  tooltip: string; // shown on hover, e.g. "Søn 13/12 · 24 ordrer · 4.310 kr."
};

type BarChartProps = {
  bars: Bar[];
  title: string; // also used as the table caption
  valueLabel: string; // e.g. "Ordrer", the column name in the table
  labelEvery?: number; // only every n-th label under the bars, so they don't overlap
};

export function BarChart({ bars, title, valueLabel, labelEvery = 1 }: BarChartProps) {
  const [active, setActive] = useState<string | null>(null);
  const [asTable, setAsTable] = useState(false);

  // The top of the scale: a "nice" number just above the largest bar (never 0, to avoid dividing by 0)
  const max = niceMax(Math.max(0, ...bars.map((b) => b.value)));

  return (
    <figure className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <figcaption className="font-medium">{title}</figcaption>
        <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => setAsTable((v) => !v)}>
          {asTable ? "Vis som diagram" : "Vis som tabel"}
        </button>
      </div>

      {asTable ? (
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th className="py-1 font-medium">{title}</th>
              <th className="py-1 text-right font-medium">{valueLabel}</th>
            </tr>
          </thead>
          <tbody>
            {bars.map((b) => (
              <tr key={b.key} className="border-t">
                <td className="py-1.5">{b.tooltip.split(" · ")[0]}</td>
                <td className="py-1.5 text-right tabular-nums">{b.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex gap-2">
          {/* The y-axis: just 0, the middle and the top, in quiet grey */}
          <div className="flex h-48 flex-col justify-between pb-6 text-right text-xs text-muted-foreground tabular-nums">
            <span>{max}</span>
            <span>{max / 2}</span>
            <span>0</span>
          </div>

          <div className="relative min-w-0 flex-1">
            {/* Gridlines behind the bars (top, middle, bottom) */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex h-42 flex-col justify-between">
              <div className="border-t border-dashed border-border" />
              <div className="border-t border-dashed border-border" />
              <div className="border-t border-border" />
            </div>

            {/* gap-0.5 = the 2px gap between bars */}
            <div className="relative flex h-48 items-end gap-0.5">
              {bars.map((b, i) => {
                const height = (b.value / max) * 100;
                const isActive = active === b.key;
                return (
                  // The whole column is the hover target, so even a 0-bar can be hovered/tapped
                  <div
                    key={b.key}
                    className="group relative flex h-full min-w-0 flex-1 flex-col justify-end"
                    onMouseEnter={() => setActive(b.key)}
                    onMouseLeave={() => setActive(null)}
                    onClick={() => setActive(isActive ? null : b.key)}
                  >
                    <div className="flex h-42 items-end">
                      <div
                        className={`w-full rounded-t-[4px] bg-primary transition-opacity ${active && !isActive ? "opacity-50" : ""}`}
                        style={{ height: `${height}%`, minHeight: b.value > 0 ? 2 : 0 }}
                      />
                    </div>
                    <span className="mt-1 h-5 truncate text-center text-xs text-muted-foreground">
                      {i % labelEvery === 0 ? b.label : ""}
                    </span>

                    {isActive && (
                      <div
                        role="tooltip"
                        className="absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-lg bg-foreground px-2.5 py-1.5 text-xs whitespace-nowrap text-background shadow"
                      >
                        {b.tooltip}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}

// 0 -> 4, 7 -> 8, 23 -> 30, 140 -> 200: a round number for the top of the scale (always even, so the middle is whole)
function niceMax(value: number): number {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 2.5, 5, 10]) {
    const candidate = step * magnitude;
    if (candidate >= value && candidate % 2 === 0) return candidate;
  }
  return 10 * magnitude;
}
