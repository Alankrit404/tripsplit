import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { expenseShares, expenses, tripMembers, trips } from "@/lib/db/schema";
import {
  assertActiveMember,
  assertCanEditExpense,
  assertTripOpen,
  getTripAccess,
} from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { resolveShares } from "@/lib/expense";
import { formatMoney, parseAmountToMinor } from "@/lib/money";
import { expenseSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; expenseId: string }> },
) {
  return handle(async () => {
    const { id, expenseId } = await params;
    const access = await getTripAccess(id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const [existing] = await db
      .select()
      .from(expenses)
      .where(and(eq(expenses.id, expenseId), eq(expenses.tripId, id)))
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
      .where(eq(tripMembers.tripId, id));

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
      await tx.delete(expenseShares).where(eq(expenseShares.expenseId, expenseId));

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
        .where(eq(expenses.id, expenseId));

      await tx.insert(expenseShares).values(
        shares.map((share) => ({
          expenseId,
          memberId: share.memberId,
          shareMinor: share.shareMinor,
          isOverride: share.isOverride,
        })),
      );

      await tx
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, id));
    });

    await logActivity(
      id,
      access.user,
      "expense-updated",
      `${access.user.name} updated ${data.title} · ${formatMoney(amountMinor, access.trip.currency)}`,
    );

    return json({ ok: true });
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; expenseId: string }> },
) {
  return handle(async () => {
    const { id, expenseId } = await params;
    const access = await getTripAccess(id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const [existing] = await db
      .select()
      .from(expenses)
      .where(and(eq(expenses.id, expenseId), eq(expenses.tripId, id)))
      .limit(1);
    if (!existing) throw new ApiError(404, "Expense not found");

    assertCanEditExpense(access, existing.createdByUserId);

    await db.transaction(async (tx) => {
      await tx.delete(expenses).where(eq(expenses.id, expenseId));
      await tx
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, id));
    });

    await logActivity(
      id,
      access.user,
      "expense-deleted",
      `${access.user.name} deleted ${existing.title} · ${formatMoney(existing.amountMinor, access.trip.currency)}`,
    );

    return json({ ok: true });
  });
}
