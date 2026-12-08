import { describe, expect, it } from "vitest";
import {
  APP_TIME_ZONE,
  dayKey,
  daysBetween,
  formatDate,
  formatDateShort,
  fromDateTimeInput,
  relativeDayLabel,
  toDateTimeInput,
} from "../src/lib/format";

describe("dayKey", () => {
  it("uses the app timezone rather than UTC", () => {
    // 20:00 UTC is already the next calendar day in IST.
    expect(dayKey("2026-12-08T20:00:00Z")).toBe("2026-12-09");
    expect(APP_TIME_ZONE).toBe("Asia/Kolkata");
  });
});

describe("daysBetween", () => {
  it("includes both the start and end date", () => {
    expect(daysBetween("2026-12-01", "2026-12-03")).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
  });

  it("returns a single day for a same-day trip", () => {
    expect(daysBetween("2026-12-01", "2026-12-01")).toEqual(["2026-12-01"]);
  });

  it("returns an empty list for invalid dates", () => {
    expect(daysBetween("not-a-date", "2026-12-03")).toEqual([]);
  });

  it("caps runaway ranges at 120 days", () => {
    expect(daysBetween("2025-01-01", "2025-12-31")).toHaveLength(120);
  });
});

describe("relativeDayLabel", () => {
  it("numbers days from the trip start", () => {
    expect(relativeDayLabel("2026-12-01", "2026-12-01")).toBe("Day 1");
    expect(relativeDayLabel("2026-12-04", "2026-12-01")).toBe("Day 4");
  });
});

describe("datetime-local helpers", () => {
  it("round-trips an IST wall-clock time", () => {
    const iso = fromDateTimeInput("2026-12-08T10:30");
    expect(iso).toBe("2026-12-08T05:00:00.000Z");
    expect(toDateTimeInput(iso)).toBe("2026-12-08T10:30");
  });

  it("handles empty values", () => {
    expect(fromDateTimeInput("")).toBe("");
    expect(toDateTimeInput(null)).toBe("");
  });
});

describe("date formatting", () => {
  it("formats date-only strings without a timezone shift", () => {
    expect(formatDate("2026-12-08")).toContain("Dec");
    expect(formatDate("2026-12-08")).toContain("2026");
    expect(formatDateShort("2026-12-08")).toContain("8");
  });
});
