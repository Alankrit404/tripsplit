import { describe, expect, it } from "vitest";
import { formatMoney, parseAmountToMinor, splitEqual, validateExactShares } from "../src/lib/money";

describe("parseAmountToMinor", () => {
  it("parses rupees and paise without floating point", () => {
    expect(parseAmountToMinor("2400")).toBe(240000);
    expect(parseAmountToMinor("2,400.50")).toBe(240050);
    expect(parseAmountToMinor("0.01")).toBe(1);
    expect(parseAmountToMinor("₹999.9")).toBe(99990);
  });

  it("rejects invalid amounts", () => {
    expect(() => parseAmountToMinor("0")).toThrow();
    expect(() => parseAmountToMinor("-5")).toThrow();
    expect(() => parseAmountToMinor("12.345")).toThrow();
    expect(() => parseAmountToMinor("abc")).toThrow();
  });
});

describe("splitEqual", () => {
  it("distributes an uneven split exactly", () => {
    const shares = splitEqual(10000, 3);
    expect(shares).toEqual([3334, 3333, 3333]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(10000);
  });

  it("handles tiny totals", () => {
    expect(splitEqual(1, 3)).toEqual([1, 0, 0]);
    expect(splitEqual(2, 3)).toEqual([1, 1, 0]);
  });

  it("always sums exactly across many cases", () => {
    for (let total = 1; total < 500; total += 7) {
      for (let people = 1; people <= 11; people += 1) {
        const shares = splitEqual(total, people);
        expect(shares).toHaveLength(people);
        expect(shares.reduce((a, b) => a + b, 0)).toBe(total);
      }
    }
  });

  it("rejects bad input", () => {
    expect(() => splitEqual(100, 0)).toThrow();
    expect(() => splitEqual(-1, 2)).toThrow();
  });
});

describe("validateExactShares", () => {
  it("accepts shares that sum to the total", () => {
    expect(() => validateExactShares(10000, [5000, 2500, 2500])).not.toThrow();
  });

  it("rejects a mismatch", () => {
    expect(() => validateExactShares(10000, [5000, 4000])).toThrow();
  });
});

describe("formatMoney", () => {
  it("formats INR from minor units", () => {
    expect(formatMoney(240000, "INR")).toContain("2,400");
    expect(formatMoney(240050, "INR")).toContain("2,400.50");
  });
});
