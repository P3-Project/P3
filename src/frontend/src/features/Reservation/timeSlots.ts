// Times a reservation can start at, and helpers for showing how long it lasts.
// Pure functions (no React), so they are easy to test.

// PPSH opens at 11 (12 on Sundays) and closes at 21 (22 in the summer). Bookings are taken in
// 15-minute steps, which is how they are written in the book today (Appendix A).
const FIRST_SLOT = 11 * 60; // 11:00, in minutes after midnight
const LAST_SLOT = 21 * 60; // 21:00, the latest start time
const STEP = 15;

// "18:45" -> 1125 (minutes after midnight)
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// 1125 -> "18:45". Wraps past midnight, so 1500 -> "01:00".
export function fromMinutes(total: number): string {
  const wrapped = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, "0")}:${String(wrapped % 60).padStart(2, "0")}`;
}

// Every bookable start time: ["11:00", "11:15", ..., "21:00"]
export const TIME_SLOTS: string[] = Array.from(
  { length: (LAST_SLOT - FIRST_SLOT) / STEP + 1 },
  (_, i) => fromMinutes(FIRST_SLOT + i * STEP),
);

// The bookable time closest to `now`: 19:14 -> "19:15", 19:05 -> "19:00".
// Before opening it gives the first slot, after the last slot it gives "" (nothing chosen),
// because a reservation for today can't start after closing time.
export function nearestSlot(now: Date = new Date()): string {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const rounded = Math.round(minutes / STEP) * STEP;
  if (rounded < FIRST_SLOT) return TIME_SLOTS[0];
  if (rounded > LAST_SLOT) return "";
  return fromMinutes(rounded);
}

// When a visit ends: "18:45:00" + 120 min -> "20:45"
export function endTime(resTime: string, durationMinutes: number): string {
  return fromMinutes(toMinutes(resTime) + durationMinutes);
}