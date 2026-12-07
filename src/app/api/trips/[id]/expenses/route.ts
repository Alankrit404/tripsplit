import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { expenseShares, expenses, tripMembers, trips } from "@/lib/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { resolveShares } from "@/lib/expense";
import { formatMoney, parseAmountToMinor } from "@/lib/money";
import { expenseSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const { id } = await params;
    const access = await getTripAccess(id);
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

    const expenseId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(expenses)
        .values({
          tripId: id,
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
        .where(eq(trips.id, id));

      return created.id;
    });

    await logActivity(
      id,
      access.user,
      "expense-added",
      `${access.user.name} added ${data.title} · ${formatMoney(amountMinor, access.trip.currency)}`,
    );

    return json({ ok: true, expenseId });
  });
}
