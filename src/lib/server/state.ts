import { eq, inArray, desc } from "drizzle-orm";
import { db } from "$lib/server/db";
import {
  activity,
  expenseShares,
  expenses,
  legs,
  payments,
  stops,
  tripMembers,
  users,
} from "$lib/server/db/schema";
import { computeBalances } from "$lib/ledger";
import { buildSettlement } from "$lib/settlement";
import { dayKey, daysBetween } from "$lib/format";
import type {
  ExpenseCategory as Category,
  StateActivity,
  StateBalance,
  StateExpense,
  StateLeg,
  StateMember,
  StatePayment,
  StateStop,
  StateTransfer,
  StateTrip,
  TripState,
} from "$lib/types";
import type { TripAccess } from "$lib/server/access";

const CATEGORIES: Category[] = [
  "stay",
  "food",
  "transport",
  "activities",
  "shopping",
  "other",
];

/**
 * The single read model for a trip screen.
 *
 * Everything the UI needs — members, stops, legs, expenses with their shares,
 * payments, activity, balances and the settlement plan — is assembled here in
 * one place so the client never has to recompute money or reconcile state.
 * Balances are derived from the immutable expense/share/payment rows on every
 * request; nothing is cached, so two phones polling at the same time always
 * converge on the same numbers.
 */
export async function buildTripState(access: TripAccess): Promise<TripState> {
  const { trip, member: me } = access;

  const memberRows = await db
    .select({
      id: tripMembers.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      role: tripMembers.role,
      joinedAt: tripMembers.joinedAt,
      leftAt: tripMembers.leftAt,
      removedAt: tripMembers.removedAt,
      avatarColor: users.avatarColor,
      upiId: users.upiId,
    })
    .from(tripMembers)
    .innerJoin(users, eq(users.id, tripMembers.userId))
    .where(eq(tripMembers.tripId, trip.id))
    .orderBy(tripMembers.joinedAt);

  const members: StateMember[] = memberRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    name: row.name,
    email: row.email,
    role: row.role,
    joinedAt: row.joinedAt.toISOString(),
    leftAt: row.leftAt?.toISOString() ?? null,
    removedAt: row.removedAt?.toISOString() ?? null,
    isActive: row.leftAt === null,
    avatarColor: row.avatarColor,
    upiId: row.upiId,
  }));

  const stopRows = await db
    .select()
    .from(stops)
    .where(eq(stops.tripId, trip.id))
    .orderBy(stops.position);

  const legRows = await db
    .select()
    .from(legs)
    .where(eq(legs.tripId, trip.id))
    .orderBy(legs.fromStopId);

  const expenseRows = await db
    .select()
    .from(expenses)
    .where(eq(expenses.tripId, trip.id))
    .orderBy(expenses.spentAt);

  const expenseIds = expenseRows.map((expense) => expense.id);
  const shareRows = expenseIds.length
    ? await db
        .select()
        .from(expenseShares)
        .where(inArray(expenseShares.expenseId, expenseIds))
    : [];

  const paymentRows = await db
    .select()
    .from(payments)
    .where(eq(payments.tripId, trip.id))
    .orderBy(desc(payments.createdAt));

  const activityRows = await db
    .select()
    .from(activity)
    .where(eq(activity.tripId, trip.id))
    .orderBy(desc(activity.createdAt))
    .limit(40);

  const sharesByExpense = new Map<string, typeof shareRows>();
  for (const share of shareRows) {
    const list = sharesByExpense.get(share.expenseId) ?? [];
    list.push(share);
    sharesByExpense.set(share.expenseId, list);
  }

  const stateExpenses: StateExpense[] = expenseRows.map((expense) => ({
    id: expense.id,
    title: expense.title,
    amountMinor: expense.amountMinor,
    category: expense.category,
    spentAt: expense.spentAt.toISOString(),
    paidByMemberId: expense.paidByMemberId,
    splitType: expense.splitType,
    notes: expense.notes,
    createdByUserId: expense.createdByUserId,
    createdAt: expense.createdAt.toISOString(),
    shares: (sharesByExpense.get(expense.id) ?? []).map((share) => ({
      memberId: share.memberId,
      shareMinor: share.shareMinor,
      isOverride: share.isOverride,
    })),
  }));

  const balances = computeBalances(
    members.map((member) => member.id),
    expenseRows.map((expense) => ({
      paidByMemberId: expense.paidByMemberId,
      amountMinor: expense.amountMinor,
    })),
    shareRows.map((share) => ({
      memberId: share.memberId,
      shareMinor: share.shareMinor,
    })),
    paymentRows.map((payment) => ({
      fromMemberId: payment.fromMemberId,
      toMemberId: payment.toMemberId,
      amountMinor: payment.amountMinor,
    })),
  );

  const stateBalances: StateBalance[] = balances;

  // Settlement is derived, not stored. If a data bug ever makes the balances
  // non-zero-sum, keep the page usable and log rather than failing the whole
  // dashboard — the raw balances are still shown and can be inspected.
  let settlement: StateTransfer[] = [];
  try {
    settlement = buildSettlement(
      balances.map((balance) => ({
        memberId: balance.memberId,
        netMinor: balance.netMinor,
      })),
    );
  } catch (error) {
    console.error("[settlement]", error);
  }

  const totalMinor = expenseRows.reduce((acc, expense) => acc + expense.amountMinor, 0);

  const perCategory = CATEGORIES.map((category) => ({
    category,
    amountMinor: expenseRows
      .filter((expense) => expense.category === category)
      .reduce((acc, expense) => acc + expense.amountMinor, 0),
  }));

  const dayTotals = new Map<string, number>();
  for (const day of daysBetween(trip.startDate, trip.endDate)) {
    dayTotals.set(day, 0);
  }
  for (const expense of expenseRows) {
    const key = dayKey(expense.spentAt);
    dayTotals.set(key, (dayTotals.get(key) ?? 0) + expense.amountMinor);
  }
  const perDay = Array.from(dayTotals.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, amountMinor]) => ({ date, amountMinor }));

  const stateTrip: StateTrip = {
    id: trip.id,
    name: trip.name,
    origin: trip.origin,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    currency: trip.currency,
    joinCode: trip.joinCode,
    status: trip.status,
    version: trip.version,
    closedAt: trip.closedAt?.toISOString() ?? null,
    adminUserId: trip.adminUserId,
  };

  const stateStops: StateStop[] = stopRows.map((stop) => ({
    id: stop.id,
    position: stop.position,
    name: stop.name,
    lat: stop.lat,
    lng: stop.lng,
    arriveAt: stop.arriveAt?.toISOString() ?? null,
    departAt: stop.departAt?.toISOString() ?? null,
    notes: stop.notes,
  }));

  const stateLegs: StateLeg[] = legRows.map((leg) => ({
    id: leg.id,
    fromStopId: leg.fromStopId,
    toStopId: leg.toStopId,
    mode: leg.mode,
    distanceKm: leg.distanceKm,
    durationMin: leg.durationMin,
    estCostMinor: leg.estCostMinor,
  }));

  const statePayments: StatePayment[] = paymentRows.map((payment) => ({
    id: payment.id,
    fromMemberId: payment.fromMemberId,
    toMemberId: payment.toMemberId,
    amountMinor: payment.amountMinor,
    createdAt: payment.createdAt.toISOString(),
  }));

  const stateActivity: StateActivity[] = activityRows.map((entry) => ({
    id: entry.id,
    actorName: entry.actorName,
    type: entry.type,
    message: entry.message,
    createdAt: entry.createdAt.toISOString(),
  }));

  return {
    trip: stateTrip,
    me: {
      memberId: me.id,
      userId: access.user.id,
      name: access.user.name,
      role: me.role,
      isActive: me.leftAt === null,
      removedAt: me.removedAt?.toISOString() ?? null,
      upiId: access.user.upiId,
    },
    members,
    stops: stateStops,
    legs: stateLegs,
    expenses: stateExpenses,
    balances: stateBalances,
    settlement,
    payments: statePayments,
    activity: stateActivity,
    totals: { totalMinor, perDay, perCategory },
    serverTime: new Date().toISOString(),
  };
}
