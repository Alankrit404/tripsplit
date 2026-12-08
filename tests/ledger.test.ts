import { describe, expect, it } from "vitest";
import { computeBalances, isEligibleAt } from "../src/lib/ledger";

const joined = new Date("2026-12-01T08:00:00+05:30");
const left = new Date("2026-12-03T18:00:00+05:30");

describe("late joiners and early leavers", () => {
  it("excludes expenses before the join time", () => {
    expect(isEligibleAt({ joinedAt: joined }, new Date("2026-11-30T20:00:00+05:30"))).toBe(false);
  });

  it("includes expenses on or after the join time", () => {
    expect(isEligibleAt({ joinedAt: joined }, joined)).toBe(true);
    expect(isEligibleAt({ joinedAt: joined }, new Date("2026-12-02T13:00:00+05:30"))).toBe(true);
  });

  it("excludes expenses after someone leaves", () => {
    expect(
      isEligibleAt({ joinedAt: joined, leftAt: left }, new Date("2026-12-04T09:00:00+05:30")),
    ).toBe(false);
  });

  it("includes expenses before someone leaves", () => {
    expect(
      isEligibleAt({ joinedAt: joined, leftAt: left }, new Date("2026-12-03T13:00:00+05:30")),
    ).toBe(true);
  });

  it("rejects an invalid expense date rather than guessing", () => {
    expect(isEligibleAt({ joinedAt: joined }, "not-a-date")).toBe(false);
  });
});

describe("computeBalances", () => {
  it("does not count your own share as a debt to yourself", () => {
    const balances = computeBalances(
      ["a", "b"],
      [{ paidByMemberId: "a", amountMinor: 10000 }],
      [
        { memberId: "a", shareMinor: 5000 },
        { memberId: "b", shareMinor: 5000 },
      ],
    );
    expect(balances).toEqual([
      { memberId: "a", paidMinor: 10000, consumedMinor: 5000, netMinor: 5000, settledMinor: 0 },
      { memberId: "b", paidMinor: 0, consumedMinor: 5000, netMinor: -5000, settledMinor: 0 },
    ]);
  });

  it("applies recorded payments towards zero", () => {
    const balances = computeBalances(
      ["a", "b"],
      [{ paidByMemberId: "a", amountMinor: 10000 }],
      [
        { memberId: "a", shareMinor: 5000 },
        { memberId: "b", shareMinor: 5000 },
      ],
      [{ fromMemberId: "b", toMemberId: "a", amountMinor: 5000 }],
    );
    expect(balances.every((line) => line.netMinor === 0)).toBe(true);
  });

  it("keeps totals equal", () => {
    const balances = computeBalances(
      ["a", "b", "c"],
      [
        { paidByMemberId: "a", amountMinor: 90000 },
        { paidByMemberId: "b", amountMinor: 24000 },
      ],
      [
        { memberId: "a", shareMinor: 38000 },
        { memberId: "b", shareMinor: 38000 },
        { memberId: "c", shareMinor: 38000 },
      ],
    );
    expect(balances.reduce((acc, line) => acc + line.netMinor, 0)).toBe(0);
    expect(balances.reduce((acc, line) => acc + line.paidMinor, 0)).toBe(114000);
    expect(balances.reduce((acc, line) => acc + line.consumedMinor, 0)).toBe(114000);
  });
});
