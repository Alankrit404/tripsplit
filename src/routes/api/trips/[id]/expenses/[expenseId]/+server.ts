import { and, eq, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { expenseShares, expenses, tripMembers, trips } from "$lib/server/db/schema";
import {
  assertActiveMember,
  assertCanEditExpense,
  assertTripOpen,
  getTripAccess,
} from "$lib/server/access";
import { logActivity } from "$lib/server/activity";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { resolveShares } from "$lib/server/expense";
import { formatMoney, parseAmountToMinor } from "$lib/money";
import { expenseSchema } from "$lib/validation";

export const PUT: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const [existing] = await db
      .select()
      .from(expenses)
      .where(and(eq(expenses.id, params.expenseId), eq(expenses.tripId, params.id)))
      .limit(1);
    if (!existing) throw new ApiError(404, "Expense not found");

    assertCanEditExpense(access, existing.createdByUserId);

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

    await db.transaction(async (tx) => {
      await tx.delete(expenseShares).where(eq(expenseShares.expenseId, params.expenseId));

      await tx
        .update(expenses)
        .set({
          title: data.title,
          amountMinor,
          category: data.category,
          spentAt,
          paidByMemberId: data.paidByMemberId,
          splitType: data.splitType,
          notes: data.notes ?? null,
          updatedAt: new Date(),
        })
        .where(eq(expenses.id, params.expenseId));

      await tx.insert(expenseShares).values(
        shares.map((share) => ({
          expenseId: params.expenseId,
          memberId: share.memberId,
          shareMinor: share.shareMinor,
          isOverride: share.isOverride,
        })),
      );

      await tx
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, params.id));
    });

    await logActivity(
      params.id,
      access.user,
      "expense-updated",
      `${access.user.name} updated ${data.title} · ${formatMoney(amountMinor, access.trip.currency)}`,
    );

    return json({ ok: true });
  });

export const DELETE: RequestHandler = ({ cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const [existing] = await db
      .select()
      .from(expenses)
      .where(and(eq(expenses.id, params.expenseId), eq(expenses.tripId, params.id)))
      .limit(1);
    if (!existing) throw new ApiError(404, "Expense not found");

    assertCanEditExpense(access, existing.createdByUserId);

    await db.transaction(async (tx) => {
      await tx.delete(expenses).where(eq(expenses.id, params.expenseId));
      await tx
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, params.id));
    });

    await logActivity(
      params.id,
      access.user,
      "expense-deleted",
      `${access.user.name} deleted ${existing.title} · ${formatMoney(existing.amountMinor, access.trip.currency)}`,
    );

    return json({ ok: true });
  });
