import { describe, it, expect } from "vitest";
import { toTitleCase, toIsoDate } from "@/lib/format";

describe("toTitleCase", () => {
  it("turns capitals into normal capitalisation", () => {
    const input = "PIZZA BOLOGNESE";

    const result = toTitleCase(input);

    expect(result).toBe("Pizza Bolognese");
  });

  it("capitalises the letter after a hyphen", () => {
    expect(toTitleCase("T-BONE STEAK")).toBe("T-Bone Steak");
  });

  it("capitalises the letter after a parenthesis", () => {
    expect(toTitleCase("CALZONE (INDBAGT)")).toBe("Calzone (Indbagt)");
  });

  it("capitalises the letter after a slash", () => {
    expect(toTitleCase("KYLLING/BACON")).toBe("Kylling/Bacon");
  });

  it("keeps the abbreviation XL in capitals", () => {
    expect(toTitleCase("PIZZA XL")).toBe("Pizza XL");
  });

  it("keeps the abbreviation BBQ in capitals", () => {
    expect(toTitleCase("BBQ BURGER")).toBe("BBQ Burger");
  });

  it("handles the Danish letters æ, ø and å", () => {
    expect(toTitleCase("ØKOLOGISK ÆBLEKAGE")).toBe("Økologisk Æblekage");
    expect(toTitleCase("ÅBEN TOAST")).toBe("Åben Toast");
  });

  it("also fixes text that is already in lower case", () => {
    expect(toTitleCase("margherita")).toBe("Margherita");
  });

  it("returns an empty string for an empty input", () => {
    expect(toTitleCase("")).toBe("");
  });

});

describe("toIsoDate", () => {
  it("formats a date as year-month-day", () => {
    const date = new Date(2026, 10, 25); // month 10 = November (months start at 0)

    const result = toIsoDate(date);

    expect(result).toBe("2026-11-25");
  });

  it("pads month and day with a leading zero", () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("gives the local date just after midnight, not the UTC date", () => {
    // 00:30 local time. In UTC this can still be the day before
    const date = new Date(2026, 10, 25, 0, 30);

    expect(toIsoDate(date)).toBe("2026-11-25");
  });

  it("gives the local date just before midnight", () => {
    const date = new Date(2026, 10, 25, 23, 59);

    expect(toIsoDate(date)).toBe("2026-11-25");
  });

  it("handles the last day of the year", () => {
    expect(toIsoDate(new Date(2026, 11, 31))).toBe("2026-12-31");
  });
});