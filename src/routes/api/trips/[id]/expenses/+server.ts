import { eq, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { expenseShares, expenses, tripMembers, trips } from "$lib/server/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "$lib/server/access";
import { logActivity } from "$lib/server/activity";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { resolveShares } from "$lib/server/expense";
import { formatMoney, parseAmountToMinor } from "$lib/money";
import { expenseSchema } from "$lib/validation";

export const POST: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const data = await parseBody(request, expenseSchema);
    const amountMinor = parseAmountToMinor(data.amount);
    const spentAt = new Date(data.spentAt);

    const members = await db
      .select({
        id: tripMembers.id,
        joinedAt: tripMembers.joinedAt,
        leftAt: tripMembers.leftAt,
      })
      .from(tripMembers)
      .where(eq(tripMembers.tripId, params.id));

    if (!members.some((member) => member.id === data.paidByMemberId)) {
      throw new ApiError(400, "The payer must be part of this trip");
    }

    const shares = resolveShares({
      amountMinor,
      spentAt,
      participantIds: data.participantIds,
      splitType: data.splitType,
      exactShares: data.exactShares,
      overrides: data.overrides,
      members,
      isAdmin: access.isAdmin,
    });

    // The expense and its shares are written together. A partial write would
    // leave money that nobody owes, so this must be one transaction.
    const expenseId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(expenses)
        .values({
          tripId: params.id,
          title: data.title,
          amountMinor,
          category: data.category,
          spentAt,
          paidByMemberId: data.paidByMemberId,
          splitType: data.splitType,
          notes: data.notes ?? null,
          createdByUserId: access.user.id,
        })
        .returning();

      await tx.insert(expenseShares).values(
        shares.map((share) => ({
          expenseId: created.id,
          memberId: share.memberId,
          shareMinor: share.shareMinor,
          isOverride: share.isOverride,
        })),
      );

      await tx
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, params.id));

      return created.id;
    });

    await logActivity(
      params.id,
      access.user,
      "expense-added",
      `${access.user.name} added ${data.title} · ${formatMoney(amountMinor, access.trip.currency)}`,
    );

    return json({ ok: true, expenseId });
  });
