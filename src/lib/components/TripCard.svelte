<script lang="ts">
  import { ArrowRight, CalendarDays, MapPin, Users, Wallet } from "@lucide/svelte";
  import { formatDateShort, dayKey, relativeDayLabel } from "$lib/format";
  import { formatMoney } from "$lib/money";
  import type { TripSummary } from "$lib/types";
  import Badge from "$lib/components/Badge.svelte";

  let { trip }: { trip: TripSummary } = $props();

  const isClosed = $derived(trip.status === "closed");
  const today = dayKey(new Date());
  const isUpcoming = $derived(today < trip.startDate);
  const isComplete = $derived(today > trip.endDate);
  const phaseLabel = $derived(
    isClosed
      ? "View report"
      : isUpcoming
        ? "Upcoming"
        : isComplete
          ? "Settle up"
          : relativeDayLabel(new Date().toISOString(), trip.startDate),
  );
  const statusLabel = $derived(
    isClosed ? "Closed" : isComplete ? "Settle up" : isUpcoming ? "Upcoming" : "Active",
  );
</script>

<a
  href={`/trips/${trip.id}`}
  class="group relative overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/5"
>
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <div class="flex items-center gap-2">
        <h3 class="truncate text-base font-semibold text-ink">{trip.name}</h3>
        {#if trip.role === "admin"}<Badge tone="teal">Admin</Badge>{/if}
      </div>
      <p class="mt-1 flex items-center gap-1.5 text-xs text-ink-soft">
        <MapPin class="size-3.5 shrink-0" />
        <span class="truncate">{trip.origin} → {trip.destination}</span>
      </p>
    </div>
    <Badge tone={isClosed ? "coral" : isComplete ? "gold" : isUpcoming ? "neutral" : "green"}>
      {statusLabel}
    </Badge>
  </div>

  <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-soft">
    <span class="inline-flex items-center gap-1.5">
      <CalendarDays class="size-3.5" /> {formatDateShort(trip.startDate)} –{" "}
      {formatDateShort(trip.endDate)}
    </span>
    <span class="inline-flex items-center gap-1.5">
      <Users class="size-3.5" /> {trip.memberCount}
    </span>
    <span class="inline-flex items-center gap-1.5">
      <Wallet class="size-3.5" /> {formatMoney(trip.totalMinor, trip.currency)}
    </span>
  </div>

  <div class="mt-4 flex items-center justify-between border-t border-line pt-3">
    <span class="text-[11px] text-ink-soft">
      {trip.role === "admin" ? "You manage this trip" : "You're on this trip"}
    </span>
    <span class="inline-flex items-center gap-1 text-xs font-semibold text-teal">
      {phaseLabel}
      <ArrowRight class="size-3.5 transition group-hover:translate-x-0.5" />
    </span>
  </div>
</a>
