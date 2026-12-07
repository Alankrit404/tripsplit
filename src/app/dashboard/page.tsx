import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Plus,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { db } from "@/lib/db";
import { tripMembers, trips } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { formatDateShort, dayKey, relativeDayLabel } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import type { TripSummary } from "@/lib/types";
import { Badge, Card } from "@/components/ui";
import { Avatar } from "@/components/ui";
import { Logo } from "@/components/logo";
import { AccountMenu } from "@/components/account-menu";
import { DemoButton } from "@/components/demo-button";
import { JoinCodeCard } from "@/components/join-code-card";

export const metadata = { title: "Your trips · TripSplit" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");

  const rows = await db
    .select({
      id: trips.id,
      name: trips.name,
      origin: trips.origin,
      destination: trips.destination,
      startDate: trips.startDate,
      endDate: trips.endDate,
      currency: trips.currency,
      status: trips.status,
      role: tripMembers.role,
      memberCount: sql<number>`(select count(*)::int from trip_members tm where tm.trip_id = ${trips.id})`,
      totalMinor: sql<number>`coalesce((select sum(e.amount_minor)::int from expenses e where e.trip_id = ${trips.id}), 0)`,
    })
    .from(tripMembers)
    .innerJoin(trips, eq(trips.id, tripMembers.tripId))
    .where(eq(tripMembers.userId, user.id))
    .orderBy(desc(trips.startDate));

  const summaries: TripSummary[] = rows.map((row) => ({
    ...row,
    memberCount: Number(row.memberCount ?? 0),
    totalMinor: Number(row.totalMinor ?? 0),
  }));

  const active = summaries.filter((trip) => trip.status === "active");
  const closed = summaries.filter((trip) => trip.status === "closed");
  const totalTracked = summaries.reduce((acc, trip) => acc + trip.totalMinor, 0);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-sand/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2.5">
            <Link
              href="/trips/new"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal px-4 text-sm font-semibold text-white transition hover:bg-teal-dark"
            >
              <Plus className="size-4" /> <span className="hidden sm:inline">New trip</span>
              <span className="sm:hidden">New</span>
            </Link>
            <AccountMenu name={user.name} avatarColor={user.avatarColor} email={user.email} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
              Your dashboard
            </p>
            <h1 className="mt-1.5 font-display text-4xl leading-tight sm:text-5xl">
              Hey {user.name.split(" ")[0]}, where to{" "}
              <span className="italic text-teal">next?</span>
            </h1>
            <p className="mt-2 text-sm text-ink-soft">
              {summaries.length === 0
                ? "One shared trip keeps the plan and the money in the same place."
                : `${summaries.length} ${summaries.length === 1 ? "trip" : "trips"} tracked · ${formatMoney(totalTracked)} in shared expenses.`}
            </p>
          </div>
          <Link
            href="/trips/new"
            className="hidden h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition hover:border-ink/20 sm:inline-flex"
          >
            <Plus className="size-4 text-teal" /> Plan a trip
          </Link>
        </div>

        {summaries.length === 0 ? (
          <div className="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <Card className="relative overflow-hidden p-7 sm:p-9">
              <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-teal-soft blur-2xl" />
              <span className="grid size-12 place-items-center rounded-2xl bg-teal text-white shadow-lg shadow-teal/25">
                <MapPin className="size-6" />
              </span>
              <h2 className="mt-5 font-display text-2xl sm:text-3xl">Plan your first trip</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
                Give it a name and dates. TripSplit creates the first and last stop,
                then you and your friends add everything in between.
              </p>
              <Link
                href="/trips/new"
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-teal px-4 text-sm font-semibold text-white transition hover:bg-teal-dark"
              >
                Create a trip <ArrowRight className="size-4" />
              </Link>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="size-4 text-coral" /> Not ready to plan?
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                Open the seeded Rajasthan trip and explore a real group ledger — join
                as the admin, the late joiner, or the friend who left early.
              </p>
              <DemoButton variant="secondary" label="Open the demo" className="mt-5 w-full" />
            </Card>
          </div>
        ) : (
          <>
            <section className="mt-7">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">Active trips</h2>
                <Badge tone="green">{active.length} active</Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {active.map((trip) => (
                  <TripCard key={trip.id} trip={trip} />
                ))}
                <Link
                  href="/trips/new"
                  className="group flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-ink/15 bg-white/40 p-6 text-center transition hover:border-teal/40 hover:bg-white"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-white text-teal shadow-sm transition group-hover:bg-teal group-hover:text-white">
                    <Plus className="size-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold">Start another trip</p>
                  <p className="mt-0.5 text-xs text-ink-soft">A weekend counts.</p>
                </Link>
              </div>
            </section>

            {closed.length > 0 ? (
              <section className="mt-9">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-ink">Closed trips</h2>
                  <Badge>{closed.length} archived</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {closed.map((trip) => (
                    <TripCard key={trip.id} trip={trip} />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}

        <div className="mt-9 grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <h3 className="text-sm font-semibold">Have a code?</h3>
            <p className="mt-0.5 text-xs text-ink-soft">
              Join the trip someone already planned.
            </p>
            <div className="mt-3">
              <JoinCodeCard />
            </div>
          </Card>
          <Card className="flex items-center justify-between gap-4 p-5">
            <div>
              <h3 className="text-sm font-semibold">Settle up in fewer payments</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                The demo shows 12 expenses between 5 friends, settled in just 4 transfers.
              </p>
            </div>
            <DemoButton
              variant="ghost"
              label="See it"
              showIcon={false}
              className="h-10 shrink-0 px-3"
            />
          </Card>
        </div>
      </main>
    </div>
  );
}

function TripCard({ trip }: { trip: TripSummary }) {
  const isClosed = trip.status === "closed";
  const today = dayKey(new Date());
  const isUpcoming = today < trip.startDate;
  const isComplete = today > trip.endDate;
  const phaseLabel = isClosed
    ? "View report"
    : isUpcoming
      ? "Upcoming"
      : isComplete
        ? "Settle up"
        : relativeDayLabel(new Date().toISOString(), trip.startDate);
  const statusLabel = isClosed ? "Closed" : isComplete ? "Settle up" : isUpcoming ? "Upcoming" : "Active";
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="group relative overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-semibold text-ink">{trip.name}</h3>
            {trip.role === "admin" ? <Badge tone="teal">Admin</Badge> : null}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-soft">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">
              {trip.origin} → {trip.destination}
            </span>
          </p>
        </div>
        <Badge tone={isClosed ? "coral" : isComplete ? "gold" : isUpcoming ? "neutral" : "green"}>
          {statusLabel}
        </Badge>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-3.5" /> {formatDateShort(trip.startDate)} –{" "}
          {formatDateShort(trip.endDate)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-3.5" /> {trip.memberCount}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Wallet className="size-3.5" /> {formatMoney(trip.totalMinor, trip.currency)}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <div className="flex -space-x-2">
          {Array.from({ length: Math.min(trip.memberCount, 4) }).map((_, index) => (
            <Avatar
              key={index}
              name={String.fromCharCode(65 + index)}
              color={["teal", "coral", "amber", "indigo"][index]}
              size="xs"
              className="ring-2 ring-white"
            />
          ))}
          {trip.memberCount > 4 ? (
            <span className="grid size-6 place-items-center rounded-full bg-sand-dark text-[9px] font-bold text-ink-soft ring-2 ring-white">
              +{trip.memberCount - 4}
            </span>
          ) : null}
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal">
          {phaseLabel}
          <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
