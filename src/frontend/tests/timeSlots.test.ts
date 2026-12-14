import { describe, expect, it } from "vitest";

import { endTime, nearestSlot, TIME_SLOTS } from "@/features/Reservation/timeSlots";

// A Date on any day at the given clock time
const at = (hours: number, minutes: number) => new Date(2026, 11, 13, hours, minutes);

describe("nearestSlot", () => {
  it("rounds to the nearest quarter hour", () => {
    expect(nearestSlot(at(19, 14))).toBe("19:15");
    expect(nearestSlot(at(19, 5))).toBe("19:00");
  });

  it("gives the first slot before opening, and nothing after the last slot", () => {
    expect(nearestSlot(at(8, 0))).toBe("11:00");
    expect(nearestSlot(at(22, 0))).toBe("");
  });

  it("always returns a time that is in the list", () => {
    expect(TIME_SLOTS).toContain(nearestSlot(at(16, 52)));
  });
});

describe("endTime", () => {
  it("adds the duration to the start time", () => {
    expect(endTime("18:45:00", 120)).toBe("20:45");
    expect(endTime("21:00", 210)).toBe("00:30"); // past midnight
  });
});