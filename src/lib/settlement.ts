export type BalanceInput = {
  memberId: string;
  netMinor: number;
};

export type Transfer = {
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
};

/**
 * Settle debts with the minimum possible number of transactions.
 *
 * For groups of up to `exactLimit` people we partition the balances into the
 * maximum number of zero-sum groups (bitmask DP), then settle each group
 * greedily. A group with k people needs exactly k - 1 transfers when it has no
 * proper zero-sum subset, so the total is provably minimal.
 *
 * Above the limit we fall back to the standard largest-debtor/largest-creditor
 * greedy matching, which is O(n log n) and produces at most n - 1 transfers.
 */
export function buildSettlement(balances: BalanceInput[], exactLimit = 12): Transfer[] {
  const active = balances.filter((balance) => balance.netMinor !== 0);
  const sum = active.reduce((acc, balance) => acc + balance.netMinor, 0);
  if (sum !== 0) {
    throw new Error("Balances must sum to zero before settling");
  }
  if (active.length < 2) return [];

  if (active.length > exactLimit) {
    return greedySettle(active);
  }

  const groups = partitionZeroSum(active);
  return groups.flatMap((group) => greedySettle(group));
}

export function greedySettle(balances: BalanceInput[]): Transfer[] {
  const debtors = balances
    .filter((balance) => balance.netMinor < 0)
    .map((balance) => ({ id: balance.memberId, amount: -balance.netMinor }))
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));

  const creditors = balances
    .filter((balance) => balance.netMinor > 0)
    .map((balance) => ({ id: balance.memberId, amount: balance.netMinor }))
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));

  const transfers: Transfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = Math.min(debtor.amount, creditor.amount);

    if (amount > 0) {
      transfers.push({
        fromMemberId: debtor.id,
        toMemberId: creditor.id,
        amountMinor: amount,
      });
    }

    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount === 0) debtorIndex += 1;
    if (creditor.amount === 0) creditorIndex += 1;
  }

  return transfers;
}

function partitionZeroSum(balances: BalanceInput[]): BalanceInput[][] {
  const n = balances.length;
  const size = 1 << n;
  const sums = new Array<number>(size).fill(0);

  for (let mask = 1; mask < size; mask += 1) {
    const low = mask & -mask;
    const index = 31 - Math.clz32(low);
    sums[mask] = sums[mask ^ low] + balances[index].netMinor;
  }

  // dp[mask] = maximum number of zero-sum groups the mask can be split into.
  const dp = new Int16Array(size).fill(-1);
  const pick = new Int32Array(size);
  dp[0] = 0;

  for (let mask = 1; mask < size; mask += 1) {
    if (sums[mask] !== 0) continue;
    const first = mask & -mask;
    let best = -1;
    let bestSub = 0;
    for (let sub = mask; sub > 0; sub = (sub - 1) & mask) {
      if ((sub & first) === 0) continue;
      if (sums[sub] !== 0) continue;
      const rest = mask ^ sub;
      if (dp[rest] < 0) continue;
      if (dp[rest] + 1 > best) {
        best = dp[rest] + 1;
        bestSub = sub;
      }
    }
    dp[mask] = best;
    pick[mask] = bestSub;
  }

  const full = size - 1;
  if (dp[full] < 0) return [balances];

  const groups: BalanceInput[][] = [];
  let mask = full;
  while (mask > 0) {
    const sub = pick[mask];
    if (sub === 0) break;
    const group: BalanceInput[] = [];
    for (let index = 0; index < n; index += 1) {
      if ((sub & (1 << index)) !== 0) group.push(balances[index]);
    }
    groups.push(group);
    mask ^= sub;
  }
  return groups;
}
