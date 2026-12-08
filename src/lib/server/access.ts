import { and, eq } from "drizzle-orm";
import type { Cookies } from "@sveltejs/kit";
import { db } from "$lib/server/db";
import {
  tripMembers,
  trips,
  type Trip,
  type TripMember,
  type User,
} from "$lib/server/db/schema";
import { getCurrentUser } from "$lib/server/auth";
import { ApiError } from "$lib/server/api";

export type TripAccess = {
  user: User;
  trip: Trip;
  member: TripMember;
  isAdmin: boolean;
};

/**
 * Every trip route starts here. Authentication and authorisation are layered
 * so a handler cannot forget a check: is there a session, does the trip exist,
 * is the caller a member. Membership alone is not enough to write — handlers
 * also call assertActiveMember / assertTripOpen / assertAdmin /
 * assertCanEditExpense depending on the operation. Client-side checks are
 * treated as UX only and carry no authority.
 */
export async function getTripAccess(cookies: Cookies, tripId: string): Promise<TripAccess> {
  const user = await getCurrentUser(cookies);
  if (!user) throw new ApiError(401, "Please sign in to continue");

  const [trip] = await db.select().from(trips).where(eq(trips.id, tripId)).limit(1);
  if (!trip) throw new ApiError(404, "Trip not found");

  const [member] = await db
    .select()
    .from(tripMembers)
    .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, user.id)))
    .limit(1);
  if (!member) throw new ApiError(403, "You are not a member of this trip");

  return { user, trip, member, isAdmin: member.role === "admin" };
}

export function assertActiveMember(access: TripAccess): void {
  if (access.member.leftAt) {
    throw new ApiError(403, "You have left this trip and can no longer make changes");
  }
}

export function assertTripOpen(trip: Trip): void {
  if (trip.status === "closed") {
    throw new ApiError(403, "This trip is closed. Reopen it to make changes.");
  }
}

export function assertAdmin(access: TripAccess): void {
  if (!access.isAdmin) throw new ApiError(403, "Only the trip admin can do that");
}

export function assertCanEditExpense(
  access: TripAccess,
  createdByUserId: string,
): void {
  if (!access.isAdmin && access.user.id !== createdByUserId) {
    throw new ApiError(403, "Only the admin or the person who added it can edit this expense");
  }
}
