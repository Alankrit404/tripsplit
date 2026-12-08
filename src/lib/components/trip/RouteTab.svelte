<script lang="ts">
  import {
    ArrowDown,
    ArrowUp,
    CalendarClock,
    Clock,
    MapPin,
    Pencil,
    Plus,
    Sparkles,
    Trash2,
  } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { formatDateTime } from "$lib/format";
  import type { StateStop, TripState } from "$lib/types";
  import { cn } from "$lib/utils";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Card from "$lib/components/Card.svelte";
  import LegCard from "$lib/components/trip/LegCard.svelte";
  import StopDialog from "$lib/components/trip/StopDialog.svelte";
  import TripMap from "$lib/components/trip/TripMap.svelte";

  let {
    tripState,
    refresh,
    onAskAi,
  }: {
    tripState: TripState;
    refresh: () => Promise<unknown>;
    onAskAi?: (stop: StateStop) => void;
  } = $props();

  let stopOpen = $state(false);
  let editingStop = $state<StateStop | null>(null);
  let busy = $state<string | null>(null);

  const legsByFrom = $derived(new Map(tripState.legs.map((leg) => [leg.fromStopId, leg])));

  async function reorder(stopId: string, direction: -1 | 1) {
    const index = tripState.stops.findIndex((stop) => stop.id === stopId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= tripState.stops.length) return;
    const ids = tripState.stops.map((stop) => stop.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    busy = "reorder";
    try {
      await api(`/api/trips/${tripState.trip.id}/stops/reorder`, {
        method: "POST",
        body: JSON.stringify({ stopIds: ids, version: tripState.trip.version }),
      });
      toast.success("Route reordered");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reorder the route");
    } finally {
      busy = null;
    }
  }

  async function removeStop(stop: StateStop) {
    if (tripState.stops.length <= 2) {
      toast.error("A route needs at least two stops");
      return;
    }
    if (!window.confirm(`Remove ${stop.name} from the route?`)) return;
    busy = stop.id;
    try {
      await api(`/api/trips/${tripState.trip.id}/stops/${stop.id}`, { method: "DELETE" });
      toast.success(`${stop.name} removed`);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove the stop");
    } finally {
      busy = null;
    }
  }

  function askAi(stop?: StateStop) {
    const target = stop ?? tripState.stops[tripState.stops.length - 1];
    if (target) onAskAi?.(target);
  }

  function stayLabel(stop: StateStop): string | null {
    if (!stop.arriveAt || !stop.departAt) return null;
    const stayMin = Math.round(
      (new Date(stop.departAt).getTime() - new Date(stop.arriveAt).getTime()) / 60_000,
    );
    if (stayMin < 0) return null;
    return `${Math.floor(stayMin / 60)}h${stayMin % 60 ? ` ${stayMin % 60}m` : ""}`;
  }
</script>

<div class="space-y-5">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="font-display text-3xl leading-tight">The route</h2>
      <p class="mt-0.5 text-sm text-ink-soft">
        {tripState.stops.length} stops ·{" "}
        {tripState.legs.length}
        {tripState.legs.length === 1 ? "leg" : "legs"} ·{" "}
        {tripState.legs
          .reduce((acc, leg) => acc + (leg.distanceKm ?? 0), 0)
          .toLocaleString("en-IN")} km
      </p>
    </div>
    <div class="flex items-center gap-2">
      {#if onAskAi && tripState.stops.length > 0}
        <Button variant="secondary" onclick={() => askAi()} class="hidden sm:inline-flex">
          <Sparkles class="size-4" /> Ask AI
        </Button>
      {/if}
      <Button
        onclick={() => {
          editingStop = null;
          stopOpen = true;
        }}
        class="hidden sm:inline-flex"
      >
        <Plus class="size-4" /> Add stop
      </Button>
    </div>
  </div>

  <TripMap stops={tripState.stops} height={220} />

  <div>
    {#each tripState.stops as stop, index (stop.id)}
      {@const leg = legsByFrom.get(stop.id)}
      {@const isFirst = index === 0}
      {@const isLast = index === tripState.stops.length - 1}
      {@const stay = stayLabel(stop)}
      <div>
        <div class="relative flex gap-3">
          <div class="flex w-7 shrink-0 flex-col items-center">
            <span
              class={cn(
                "z-10 grid size-7 place-items-center rounded-full border-2 text-[10px] font-bold",
                isFirst
                  ? "border-teal bg-teal text-white"
                  : isLast
                    ? "border-coral bg-coral text-white"
                    : "border-teal/40 bg-white text-teal",
              )}
            >
              {index + 1}
            </span>
            {#if !isLast}
              <span class="w-0 flex-1 border-l-2 border-dashed border-teal/25"></span>
            {/if}
          </div>

          <Card class="mb-3 flex-1 overflow-hidden">
            <div class="flex items-start gap-2 px-4 py-3">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <h3 class="text-sm font-semibold text-ink">{stop.name}</h3>
                  {#if isFirst}<Badge tone="teal">Start</Badge>{/if}
                  {#if isLast}<Badge tone="coral">Finish</Badge>{/if}
                  {#if !stop.lat}
                    <span class="inline-flex items-center gap-0.5 text-[10px] text-on-tertiary-container">
                      <MapPin class="size-2.5" /> no map pin
                    </span>
                  {/if}
                </div>
                {#if stop.arriveAt || stop.departAt}
                  <p class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ink-soft">
                    {#if stop.arriveAt}
                      <span class="inline-flex items-center gap-1">
                        <CalendarClock class="size-3" /> in {formatDateTime(stop.arriveAt)}
                      </span>
                    {/if}
                    {#if stop.departAt}
                      <span class="inline-flex items-center gap-1">
                        <Clock class="size-3" /> out {formatDateTime(stop.departAt)}
                      </span>
                    {/if}
                    {#if stay}
                      <span class="inline-flex items-center gap-1">
                        <Clock class="size-3" /> stay {stay}
                      </span>
                    {/if}
                  </p>
                {/if}
                {#if stop.notes}
                  <p class="mt-1.5 text-xs leading-relaxed text-ink-soft">{stop.notes}</p>
                {/if}
              </div>
              <div class="flex shrink-0 items-center gap-0.5">
                {#if onAskAi}
                  <button
                    type="button"
                    onclick={() => askAi(stop)}
                    class="grid size-7 place-items-center rounded-lg text-teal transition hover:bg-teal-soft"
                    aria-label={`Ask AI about ${stop.name}`}
                    title="Ask AI about this stop"
                  >
                    <Sparkles class="size-3.5" />
                  </button>
                {/if}
                <button
                  type="button"
                  onclick={() => reorder(stop.id, -1)}
                  disabled={isFirst || busy !== null}
                  class="grid size-7 place-items-center rounded-lg text-ink-soft transition hover:bg-sand-dark disabled:opacity-25"
                  aria-label={`Move ${stop.name} up`}
                >
                  <ArrowUp class="size-3.5" />
                </button>
                <button
                  type="button"
                  onclick={() => reorder(stop.id, 1)}
                  disabled={isLast || busy !== null}
                  class="grid size-7 place-items-center rounded-lg text-ink-soft transition hover:bg-sand-dark disabled:opacity-25"
                  aria-label={`Move ${stop.name} down`}
                >
                  <ArrowDown class="size-3.5" />
                </button>
                <button
                  type="button"
                  onclick={() => {
                    editingStop = stop;
                    stopOpen = true;
                  }}
                  class="grid size-7 place-items-center rounded-lg text-ink-soft transition hover:bg-sand-dark"
                  aria-label={`Edit ${stop.name}`}
                >
                  <Pencil class="size-3.5" />
                </button>
                <button
                  type="button"
                  onclick={() => removeStop(stop)}
                  disabled={tripState.stops.length <= 2 || busy !== null}
                  class="grid size-7 place-items-center rounded-lg text-ink-soft transition hover:bg-secondary-container hover:text-[var(--sem-owe-text)] disabled:opacity-25"
                  aria-label={`Remove ${stop.name}`}
                >
                  <Trash2 class="size-3.5" />
                </button>
              </div>
            </div>
          </Card>
        </div>

        {#if leg}
          <div class="flex gap-3">
            <div class="w-7 shrink-0"></div>
            <LegCard leg={leg} {tripState} {refresh} class="mb-3 flex-1" />
          </div>
        {/if}
      </div>
    {/each}
  </div>

  <div class="flex justify-center sm:hidden">
    <Button
      onclick={() => {
        editingStop = null;
        stopOpen = true;
      }}
      class="w-full max-w-xs"
    >
      <Plus class="size-4" /> Add a stop
    </Button>
  </div>

  <StopDialog
    open={stopOpen}
    onClose={() => (stopOpen = false)}
    {tripState}
    stop={editingStop}
    {refresh}
  />
</div>
