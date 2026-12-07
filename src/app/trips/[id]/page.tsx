import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { tripMembers, trips } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { buildTripState } from "@/lib/state";
import { TripShell } from "@/components/trip/trip-shell";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [trip] = await db
    .select({ name: trips.name })
    .from(trips)
    .where(eq(trips.id, id))
    .limit(1);
  return { title: trip ? `${trip.name} · TripSplit` : "Trip · TripSplit" };
}

export default async function TripPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/trips/${id}`);

  const [trip] = await db.select().from(trips).where(eq(trips.id, id)).limit(1);
  if (!trip) notFound();

  const [member] = await db
    .select()
    .from(tripMembers)
    .where(and(eq(tripMembers.tripId, trip.id), eq(tripMembers.userId, user.id)))
    .limit(1);

  if (!member) {
    redirect(`/join?code=${trip.joinCode}`);
  }

  const state = await buildTripState({
    user,
    trip,
    member,
    isAdmin: member.role === "admin",
  });

  return <TripShell initialState={state} />;
}
