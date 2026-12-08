import { describe, expect, it } from "vitest";
import { buildSettlement, greedySettle, type BalanceInput } from "../src/lib/settlement";

function totals(balances: BalanceInput[]) {
  return {
    credit: balances.filter((b) => b.netMinor > 0).reduce((a, b) => a + b.netMinor, 0),
    debit: balances.filter((b) => b.netMinor < 0).reduce((a, b) => a - b.netMinor, 0),
  };
}

function applyTransfers(balances: BalanceInput[], transfers: ReturnType<typeof buildSettlement>) {
  const net = new Map(balances.map((b) => [b.memberId, b.netMinor]));
  for (const transfer of transfers) {
    net.set(transfer.fromMemberId, (net.get(transfer.fromMemberId) ?? 0) + transfer.amountMinor);
    net.set(transfer.toMemberId, (net.get(transfer.toMemberId) ?? 0) - transfer.amountMinor);
  }
  return net;
}

describe("buildSettlement", () => {
  it("returns nothing when everyone is settled", () => {
    expect(buildSettlement([{ memberId: "a", netMinor: 0 }])).toEqual([]);
  });

  it("settles a simple debt in one transfer", () => {
    const balances = [
      { memberId: "a", netMinor: -5000 },
      { memberId: "b", netMinor: 5000 },
    ];
    expect(buildSettlement(balances)).toEqual([
      { fromMemberId: "a", toMemberId: "b", amountMinor: 5000 },
    ]);
  });

  it("collapses circular debts", () => {
    const balances = [
      { memberId: "a", netMinor: -1000 },
      { memberId: "b", netMinor: 1000 },
      { memberId: "c", netMinor: 0 },
    ];
    expect(buildSettlement(balances)).toHaveLength(1);
  });

  it("uses the minimum number of transfers", () => {
    const balances = [
      { memberId: "a", netMinor: -5000 },
      { memberId: "b", netMinor: -5000 },
      { memberId: "c", netMinor: 5000 },
      { memberId: "d", netMinor: 5000 },
    ];
    const transfers = buildSettlement(balances);
    expect(transfers).toHaveLength(2);
    for (const value of applyTransfers(balances, transfers).values()) {
      expect(value).toBe(0);
    }
  });

  it("does not use more transfers than greedy", () => {
    const balances = [
      { memberId: "a", netMinor: -6000 },
      { memberId: "b", netMinor: -4000 },
      { memberId: "c", netMinor: 5000 },
      { memberId: "d", netMinor: 5000 },
    ];
    const minimal = buildSettlement(balances);
    const greedy = greedySettle(balances);
    expect(minimal.length).toBeLessThanOrEqual(greedy.length);
    expect(minimal).toHaveLength(3);
  });

  it("conserves money across every case", () => {
    const cases: BalanceInput[][] = [
      [
        { memberId: "a", netMinor: -3334 },
        { memberId: "b", netMinor: -3333 },
        { memberId: "c", netMinor: 6667 },
      ],
      [
        { memberId: "a", netMinor: -12345 },
        { memberId: "b", netMinor: 6789 },
        { memberId: "c", netMinor: 5556 },
      ],
      [
        { memberId: "a", netMinor: -100 },
        { memberId: "b", netMinor: -200 },
        { memberId: "c", netMinor: -300 },
        { memberId: "d", netMinor: 600 },
      ],
    ];

    for (const balances of cases) {
      const transfers = buildSettlement(balances);
      const net = applyTransfers(balances, transfers);
      for (const value of net.values()) expect(value).toBe(0);
      const { credit, debit } = totals(balances);
      expect(credit).toBe(debit);
      expect(transfers.every((t) => t.amountMinor > 0)).toBe(true);
    }
  });

  it("rejects unbalanced input", () => {
    expect(() => buildSettlement([{ memberId: "a", netMinor: -10 }])).toThrow();
  });

  it("uses the greedy fallback for groups larger than the exact limit", () => {
    const balances: BalanceInput[] = [
      ...Array.from({ length: 6 }, (_, index) => ({
        memberId: `d${index}`,
        netMinor: -1000,
      })),
      ...Array.from({ length: 6 }, (_, index) => ({
        memberId: `c${index}`,
        netMinor: 900,
      })),
      { memberId: "c-remainder", netMinor: 600 },
    ];

    const transfers = buildSettlement(balances);
    expect(transfers).toHaveLength(12);
    for (const value of applyTransfers(balances, transfers).values()) {
      expect(value).toBe(0);
    }
  });
});
