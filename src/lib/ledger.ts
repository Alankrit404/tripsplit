export type MembershipWindow = {
  joinedAt: Date | string;
  leftAt?: Date | string | null;
};

export function toTime(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

/**
 * A member participates in an expense only if it happened within their window:
 * on/after they joined and on/before they left (if they left).
 */
export function isEligibleAt(window: MembershipWindow, at: Date | string): boolean {
  const time = toTime(at);
  if (!Number.isFinite(time)) return false;
  if (time < toTime(window.joinedAt)) return false;
  if (window.leftAt && time > toTime(window.leftAt)) return false;
  return true;
}

export function eligibleMembers<T extends MembershipWindow>(members: T[], at: Date | string): T[] {
  return members.filter((member) => isEligibleAt(member, at));
}

export type BalanceLine = {
  memberId: string;
  paidMinor: number;
  consumedMinor: number;
  netMinor: number;
  settledMinor: number;
};

export type ExpenseLine = {
  paidByMemberId: string;
  amountMinor: number;
};

export type ShareLine = {
  memberId: string;
  shareMinor: number;
};

export type PaymentLine = {
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
};

/**
 * net = paid - consumed + settlementDelta
 *
 * net > 0  -> this member is owed money
 * net < 0  -> this member owes money
 * A recorded payment from A to B moves both balances towards zero: the payer's
 * net rises by the amount, the receiver's falls by it. Keeping payments in the
 * same equation means the balance view, settlement plan and reports all share
 * one definition of "who owes whom".
 */
export function computeBalances(
  memberIds: string[],
  expenses: ExpenseLine[],
  shares: ShareLine[],
  payments: PaymentLine[] = [],
): BalanceLine[] {
  const paid = new Map<string, number>();
  const consumed = new Map<string, number>();
  const settled = new Map<string, number>();

  for (const id of memberIds) {
    paid.set(id, 0);
    consumed.set(id, 0);
    settled.set(id, 0);
  }

  for (const expense of expenses) {
    paid.set(expense.paidByMemberId, (paid.get(expense.paidByMemberId) ?? 0) + expense.amountMinor);
  }

  for (const share of shares) {
    consumed.set(share.memberId, (consumed.get(share.memberId) ?? 0) + share.shareMinor);
  }

  for (const payment of payments) {
    settled.set(payment.fromMemberId, (settled.get(payment.fromMemberId) ?? 0) + payment.amountMinor);
    settled.set(payment.toMemberId, (settled.get(payment.toMemberId) ?? 0) - payment.amountMinor);
  }

  return memberIds.map((memberId) => {
    const paidMinor = paid.get(memberId) ?? 0;
    const consumedMinor = consumed.get(memberId) ?? 0;
    const settlementDelta = settled.get(memberId) ?? 0;
    return {
      memberId,
      paidMinor,
      consumedMinor,
      netMinor: paidMinor - consumedMinor + settlementDelta,
      settledMinor: settlementDelta,
    };
  });
}
