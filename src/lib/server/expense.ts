import { ApiError } from "$lib/server/api";
import { isEligibleAt } from "$lib/ledger";
import { parseAmountToMinor, splitEqual, validateExactShares } from "$lib/money";

export type ShareMember = {
  id: string;
  joinedAt: Date;
  leftAt: Date | null;
};

export type ResolveSharesInput = {
  amountMinor: number;
  spentAt: Date;
  participantIds: string[];
  splitType: "equal" | "exact";
  exactShares?: { memberId: string; amount: string | number }[];
  overrides?: string[];
  members: ShareMember[];
  isAdmin: boolean;
};

export type ResolvedShare = {
  memberId: string;
  shareMinor: number;
  isOverride: boolean;
};

/**
 * Turn "who was there" into "who owes what" for a single expense.
 *
 * The join/leave window is the core rule: a member is only charged for an
 * expense dated inside their stay. Admins may explicitly override that for a
 * specific person (for example a friend who booked a hotel before joining),
 * and the override is stored on the share so reports can show why it exists.
 * Exact splits are validated to sum to the total in integer paise; equal
 * splits use largest-remainder so the shares always add up exactly.
 */
export function resolveShares(input: ResolveSharesInput): ResolvedShare[] {
  const memberOrder = new Map(input.members.map((member, index) => [member.id, index]));
  const memberIds = new Set(input.members.map((member) => member.id));

  for (const id of input.participantIds) {
    if (!memberIds.has(id)) {
      throw new ApiError(400, "One of the selected people is not part of this trip");
    }
  }

  const eligible = new Set(
    input.members
      .filter((member) =>
        isEligibleAt({ joinedAt: member.joinedAt, leftAt: member.leftAt }, input.spentAt),
      )
      .map((member) => member.id),
  );

  const overrideSet = new Set(input.overrides ?? []);
  for (const id of overrideSet) {
    if (!memberIds.has(id)) {
      throw new ApiError(400, "One of the overridden people is not part of this trip");
    }
    if (!input.participantIds.includes(id)) {
      throw new ApiError(400, "Overridden people must also be selected for the split");
    }
  }

  if (!input.isAdmin && [...overrideSet].some((id) => !eligible.has(id))) {
    throw new ApiError(
      403,
      "Only the trip admin can include someone outside their join/leave dates",
    );
  }

  const chosen = input.participantIds
    .filter((id) => eligible.has(id) || (input.isAdmin && overrideSet.has(id)))
    .sort((a, b) => (memberOrder.get(a) ?? 0) - (memberOrder.get(b) ?? 0));

  if (chosen.length === 0) {
    throw new ApiError(
      400,
      "Nobody selected is eligible for this date. The admin can add them explicitly.",
    );
  }

  if (input.splitType === "equal") {
    const amounts = splitEqual(input.amountMinor, chosen.length);
    return chosen.map((memberId, index) => ({
      memberId,
      shareMinor: amounts[index],
      isOverride: !eligible.has(memberId),
    }));
  }

  const exact = new Map<string, number>();
  for (const row of input.exactShares ?? []) {
    if (!input.participantIds.includes(row.memberId)) {
      throw new ApiError(400, "An exact share belongs to someone not selected");
    }
    exact.set(row.memberId, parseAmountToMinor(row.amount));
  }

  for (const id of chosen) {
    if (!exact.has(id)) {
      throw new ApiError(400, "Add an exact amount for every selected person");
    }
  }

  const shares = chosen
    .map((memberId) => ({
      memberId,
      shareMinor: exact.get(memberId) ?? 0,
      isOverride: !eligible.has(memberId),
    }))
    .filter((share) => share.shareMinor > 0);

  validateExactShares(
    input.amountMinor,
    shares.map((share) => share.shareMinor),
  );

  return shares;
}
