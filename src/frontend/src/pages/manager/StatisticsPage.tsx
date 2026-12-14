import { useState } from "react";

import { BarChart } from "@/features/manager/BarChart";
import { useStatistics } from "@/features/manager/api";
import { formatPrice, toIsoDate, toTitleCase } from "@/lib/format";

// Quick periods, like on the order history page. "Selv" = choose the dates yourself.
const PRESETS = [
  { days: 1, label: "I dag" },
  { days: 7, label: "7 dage" },
  { days: 30, label: "30 dage" },
];

// The period that ends today and is `days` long, as yyyy-mm-dd
function lastDays(days: number) {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - (days - 1));
  return { from: toIsoDate(from), to: toIsoDate(to) };
}

// "2026-12-13" -> "13/12"
const shortDate = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

// "2026-12-13" -> "søn 13/12"
const dayAndDate = (iso: string) =>
  `${new Date(`${iso}T12:00:00`).toLocaleDateString("da-DK", { weekday: "short" })} ${shortDate(iso)}`;

// C.4: the owner's overview of sales and workload for a chosen period.
export default function StatisticsPage() {
  const [preset, setPreset] = useState<number | null>(7); // null = own dates
  const [period, setPeriod] = useState(lastDays(7));
  const stats = useStatistics(period.from, period.to);
  const data = stats.data;

  function choosePreset(days: number) {
    setPreset(days);
    setPeriod(lastDays(days));
  }

  const oneDay = period.from === period.to;
  const topQuantity = Math.max(1, ...(data?.topDishes.map((d) => d.quantity) ?? [1]));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-medium">Statistik</h1>
          <p className="mt-1 text-muted-foreground">
            Ordrer og salg {oneDay ? `d. ${shortDate(period.from)}` : `fra ${shortDate(period.from)} til ${shortDate(period.to)}`}.
          </p>
        </div>

        {/* Filters in one row: quick periods + own dates */}
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Periode" className="flex rounded-xl bg-muted p-1">
            {PRESETS.map((p) => (
              <button
                key={p.days}
                type="button"
                aria-pressed={preset === p.days}
                onClick={() => choosePreset(p.days)}
                className={`h-10 rounded-lg px-4 text-sm transition ${
                  preset === p.days ? "bg-background font-medium shadow-sm" : "text-muted-foreground"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">Fra</span>
            <input
              type="date"
              value={period.from}
              max={period.to}
              onChange={(e) => {
                setPreset(null);
                setPeriod({ ...period, from: e.target.value });
              }}
              className="h-12 rounded-lg border bg-card px-3"
            />
          </label>
          <span className="text-muted-foreground">–</span>
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">Til</span>
            <input
              type="date"
              value={period.to}
              min={period.from}
              onChange={(e) => {
                setPreset(null);
                setPeriod({ ...period, to: e.target.value });
              }}
              className="h-12 rounded-lg border bg-card px-3"
            />
          </label>
        </div>
      </header>

      {stats.isError && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-destructive">
          {stats.error.message}
        </p>
      )}
      {stats.isPending && <p className="py-16 text-center text-muted-foreground">Henter statistik...</p>}

      {data && (
        // Slightly faded while a new period loads, so it's clear the numbers are about to change
        <div className={`space-y-6 transition-opacity ${stats.isFetching ? "opacity-60" : ""}`}>
          {/* --- The headline numbers --- */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile label="Ordrer" value={String(data.orders)} note={`${data.closedOrders} betalt`} />
            <StatTile label="Omsætning" value={formatPrice(data.revenue)} note="betalte ordrer" />
            <StatTile label="Gns. pr. ordre" value={formatPrice(data.averagePerOrder)} note="betalte ordrer" />
            <StatTile label="Retter lavet" value={String(data.dishes)} note="sendt til køkkenet" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* --- Orders per day (not useful for a single day) --- */}
            {!oneDay && (
              <section className="rounded-2xl border bg-card p-5">
                <BarChart
                  title="Ordrer pr. dag"
                  valueLabel="Ordrer"
                  labelEvery={data.perDay.length > 14 ? 5 : 1}
                  bars={data.perDay.map((d) => ({
                    key: d.date,
                    label: shortDate(d.date),
                    value: d.orders,
                    tooltip: `${dayAndDate(d.date)} · ${d.orders} ordrer · ${formatPrice(d.revenue)}`,
                  }))}
                />
              </section>
            )}

            {/* --- Busiest hours (workload) --- */}
            <section className={`rounded-2xl border bg-card p-5 ${oneDay ? "lg:col-span-2" : ""}`}>
              <BarChart
                title="Ordrer pr. time"
                valueLabel="Ordrer"
                bars={data.perHour.map((h) => ({
                  key: String(h.hour),
                  label: String(h.hour).padStart(2, "0"),
                  value: h.orders,
                  tooltip: `kl. ${String(h.hour).padStart(2, "0")}-${String((h.hour + 1) % 24).padStart(2, "0")} · ${h.orders} ordrer`,
                }))}
              />
            </section>
          </div>

          {/* --- Most ordered dishes --- */}
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-medium">Mest bestilte retter</h2>
            {data.topDishes.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">Ingen retter i perioden.</p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="w-10 py-2 font-medium">#</th>
                    <th className="py-2 font-medium">Ret</th>
                    <th className="w-2/5 py-2 font-medium">Antal</th>
                    <th className="w-28 py-2 text-right font-medium">Omsætning</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topDishes.map((dish, i) => (
                    <tr key={`${dish.name}-${dish.dishNumber}`} className="border-t">
                      <td className="py-2.5 text-muted-foreground tabular-nums">{i + 1}</td>
                      <td className="py-2.5">
                        {dish.dishNumber && <span className="mr-2 text-muted-foreground tabular-nums">{dish.dishNumber}</span>}
                        {toTitleCase(dish.name)}
                      </td>
                      {/* A thin bar next to the number, so the ranking can be seen at a glance */}
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2.5 rounded-r-[4px] bg-primary"
                            style={{ width: `${(dish.quantity / topQuantity) * 100}%`, minWidth: 2 }}
                          />
                          <span className="tabular-nums">{dish.quantity}</span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{formatPrice(dish.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

// One headline number with a short explanation under it
function StatTile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-3xl font-medium tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
