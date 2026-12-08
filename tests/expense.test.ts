import { describe, expect, it } from "vitest";
import { ApiError } from "../src/lib/server/api";
import { resolveShares, type ShareMember } from "../src/lib/server/expense";
import { MoneyError } from "../src/lib/money";

const joined = new Date("2026-12-01T08:00:00+05:30");
const duringStay = new Date("2026-12-02T12:00:00+05:30");
const afterCLeft = new Date("2026-12-02T20:00:00+05:30");

const members: ShareMember[] = [
  { id: "a", joinedAt: joined, leftAt: null },
  { id: "b", joinedAt: new Date("2026-12-03T08:00:00+05:30"), leftAt: null },
  { id: "c", joinedAt: joined, leftAt: new Date("2026-12-02T18:00:00+05:30") },
];

function statusOf(fn: () => unknown): number {
  try {
    fn();
  } catch (error) {
    if (error instanceof ApiError) return error.status;
    throw error;
  }
  throw new Error("Expected an ApiError");
}

describe("resolveShares — eligibility windows", () => {
  it("charges only members inside their join and leave window", () => {
    const shares = resolveShares({
      amountMinor: 1000,
      spentAt: duringStay,
      participantIds: ["a", "b", "c"],
      splitType: "equal",
      members,
      isAdmin: false,
    });

    expect(shares).toEqual([
      { memberId: "a", shareMinor: 500, isOverride: false },
      { memberId: "c", shareMinor: 500, isOverride: false },
    ]);
  });

  it("excludes a member who left before the expense", () => {
    const shares = resolveShares({
      amountMinor: 1000,
      spentAt: afterCLeft,
      participantIds: ["a", "c"],
      splitType: "equal",
      members,
      isAdmin: false,
    });

    expect(shares).toEqual([{ memberId: "a", shareMinor: 1000, isOverride: false }]);
  });

  it("splits leftover paise deterministically in member order", () => {
    const shares = resolveShares({
      amountMinor: 1000,
      spentAt: duringStay,
      participantIds: ["c", "a"],
      splitType: "equal",
      members,
      isAdmin: false,
    });

    expect(shares.map((share) => share.shareMinor)).toEqual([500, 500]);
    expect(shares.map((share) => share.memberId)).toEqual(["a", "c"]);
  });
});

describe("resolveShares — admin overrides", () => {
  it("lets an admin include someone outside their window and flags it", () => {
    const shares = resolveShares({
      amountMinor: 1000,
      spentAt: duringStay,
      participantIds: ["a", "b", "c"],
      splitType: "equal",
      overrides: ["b"],
      members,
      isAdmin: true,
    });

    expect(shares).toEqual([
      { memberId: "a", shareMinor: 334, isOverride: false },
      { memberId: "b", shareMinor: 333, isOverride: true },
      { memberId: "c", shareMinor: 333, isOverride: false },
    ]);
  });

  it("refuses an override from a non-admin", () => {
    expect(
      statusOf(() =>
        resolveShares({
          amountMinor: 1000,
          spentAt: duringStay,
          participantIds: ["a", "b"],
          splitType: "equal",
          overrides: ["b"],
          members,
          isAdmin: false,
        }),
      ),
    ).toBe(403);
  });

  it("requires an overridden member to also be selected", () => {
    expect(
      statusOf(() =>
        resolveShares({
          amountMinor: 1000,
          spentAt: duringStay,
          participantIds: ["a"],
          splitType: "equal",
          overrides: ["b"],
          members,
          isAdmin: true,
        }),
      ),
    ).toBe(400);
  });

  it("rejects a participant who is not on the trip", () => {
    expect(
      statusOf(() =>
        resolveShares({
          amountMinor: 1000,
          spentAt: duringStay,
          participantIds: ["a", "stranger"],
          splitType: "equal",
          members,
          isAdmin: false,
        }),
      ),
    ).toBe(400);
  });

  it("rejects an expense where nobody selected is eligible", () => {
    expect(
      statusOf(() =>
        resolveShares({
          amountMinor: 1000,
          spentAt: afterCLeft,
          participantIds: ["b", "c"],
          splitType: "equal",
          members,
          isAdmin: false,
        }),
      ),
    ).toBe(400);
  });
});

describe("resolveShares — exact splits", () => {
  const base = {
    amountMinor: 1000,
    spentAt: duringStay,
    participantIds: ["a", "c"],
    splitType: "exact" as const,
    members,
    isAdmin: false,
  };

  it("accepts exact shares that sum to the total", () => {
    expect(
      resolveShares({
        ...base,
        exactShares: [
          { memberId: "a", amount: "6" },
          { memberId: "c", amount: "4" },
        ],
      }),
    ).toEqual([
      { memberId: "a", shareMinor: 600, isOverride: false },
      { memberId: "c", shareMinor: 400, isOverride: false },
    ]);
  });

  it("rejects exact shares that do not add up", () => {
    expect(() =>
      resolveShares({
        ...base,
        exactShares: [
          { memberId: "a", amount: "6" },
          { memberId: "c", amount: "3.99" },
        ],
      }),
    ).toThrow(MoneyError);
  });

  it("requires an exact amount for every selected person", () => {
    expect(
      statusOf(() =>
        resolveShares({
          ...base,
          exactShares: [{ memberId: "a", amount: "10" }],
        }),
      ),
    ).toBe(400);
  });

  it("rejects an exact share for someone not selected", () => {
    expect(
      statusOf(() =>
        resolveShares({
          ...base,
          exactShares: [
            { memberId: "a", amount: "10" },
            { memberId: "b", amount: "1" },
          ],
        }),
      ),
    ).toBe(400);
  });

  it("accepts a single-person exact split", () => {
    const shares = resolveShares({
      ...base,
      participantIds: ["a"],
      exactShares: [{ memberId: "a", amount: "10" }],
    });
    expect(shares).toEqual([{ memberId: "a", shareMinor: 1000, isOverride: false }]);
  });

  it("rejects a zero exact share", () => {
    expect(() =>
      resolveShares({
        ...base,
        exactShares: [
          { memberId: "a", amount: "10" },
          { memberId: "c", amount: "0" },
        ],
      }),
    ).toThrow(MoneyError);
  });
});
