<script lang="ts">
  import { ChevronDown, X } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { formatMoney, minorToInput, parseAmountToMinor } from "$lib/money";
  import {
    MODE_META,
    type StateLeg,
    type TravelMode,
    type TripState,
  } from "$lib/types";
  import { cn } from "$lib/utils";
  import { inputClass, labelClass } from "$lib/ui";
  import Button from "$lib/components/Button.svelte";

  let {
    leg,
    tripState,
    refresh,
    class: className = "",
  }: {
    leg: StateLeg;
    tripState: TripState;
    refresh: () => Promise<unknown>;
    class?: string;
  } = $props();

  let editing = $state(false);
  let distance = $state("");
  let duration = $state("");
  let cost = $state("");
  let saving = $state(false);

  function toggleEdit() {
    if (!editing) {
      distance = leg.distanceKm?.toString() ?? "";
      duration = leg.durationMin?.toString() ?? "";
      cost = leg.estCostMinor ? minorToInput(leg.estCostMinor) : "";
    }
    editing = !editing;
  }

  async function setLegMode(nextMode: TravelMode) {
    if (nextMode === leg.mode) return;
    saving = true;
    try {
      await api(`/api/trips/${tripState.trip.id}/legs/${leg.id}`, {
        method: "PATCH",
        body: JSON.stringify({ mode: nextMode }),
      });
      toast.success(`Leg set to ${MODE_META[nextMode].label}`);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the leg");
    } finally {
      saving = false;
    }
  }

  async function save() {
    saving = true;
    try {
      let costMinor: number | null = null;
      if (cost.trim()) costMinor = parseAmountToMinor(cost);
      const distanceValue = distance.trim() ? Number(distance) : null;
      if (distanceValue !== null && (!Number.isFinite(distanceValue) || distanceValue < 0)) {
        throw new Error("Enter a valid distance");
      }
      const durationValue = duration.trim() ? Math.round(Number(duration)) : null;
      if (durationValue !== null && (!Number.isFinite(durationValue) || durationValue < 0)) {
        throw new Error("Enter a valid duration");
      }
      await api(`/api/trips/${tripState.trip.id}/legs/${leg.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          distanceKm: distanceValue,
          durationMin: durationValue,
          estCostMinor: costMinor,
        }),
      });
      toast.success("Journey updated");
      editing = false;
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the journey");
    } finally {
      saving = false;
    }
  }
</script>

<div class={cn("rounded-xl border border-line bg-white/70 px-3 py-2.5", className)}>
  <div class="flex flex-wrap items-center gap-2">
    <div class="flex flex-wrap gap-1">
      {#each Object.keys(MODE_META) as key (key)}
        {@const mode = key as TravelMode}
        <button
          type="button"
          onclick={() => setLegMode(mode)}
          disabled={saving}
          title={MODE_META[mode].label}
          class={cn(
            "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[10px] font-medium transition",
            leg.mode === mode
              ? "border-teal bg-teal-soft text-teal-dark"
              : "border-line bg-white text-ink-soft hover:border-ink/20",
          )}
        >
          <span>{MODE_META[mode].emoji}</span>
          <span class="hidden sm:inline">{MODE_META[mode].label}</span>
        </button>
      {/each}
    </div>
    <div class="ml-auto flex items-center gap-2 text-[10px] text-ink-soft">
      {#if leg.distanceKm}<span>{leg.distanceKm} km</span>{/if}
      {#if leg.durationMin}
        <span>{Math.floor(leg.durationMin / 60)}h {leg.durationMin % 60}m</span>
      {/if}
      {#if leg.estCostMinor}
        <span class="font-semibold text-ink">
          {formatMoney(leg.estCostMinor, tripState.trip.currency)}
        </span>
      {/if}
      <button
        type="button"
        onclick={toggleEdit}
        class="grid size-6 place-items-center rounded text-ink-soft hover:bg-sand-dark"
        aria-label="Edit journey details"
      >
        <ChevronDown class={cn("size-3.5 transition", editing && "rotate-180")} />
      </button>
    </div>
  </div>
  {#if editing}
    <div class="mt-2.5 grid grid-cols-2 gap-2 border-t border-dashed border-line pt-2.5 sm:grid-cols-4">
      <div>
        <span class={`${labelClass} text-[9px]`}>Distance (km)</span>
        <input inputmode="decimal" placeholder="280" class={`${inputClass} h-9 text-sm`} bind:value={distance} />
      </div>
      <div>
        <span class={`${labelClass} text-[9px]`}>Duration (min)</span>
        <input inputmode="numeric" placeholder="270" class={`${inputClass} h-9 text-sm`} bind:value={duration} />
      </div>
      <div>
        <span class={`${labelClass} text-[9px]`}>Est. cost ({tripState.trip.currency})</span>
        <input inputmode="decimal" placeholder="3,600" class={`${inputClass} h-9 text-sm`} bind:value={cost} />
      </div>
      <div class="flex items-end gap-1.5">
        <Button size="sm" onclick={save} loading={saving} class="h-9 flex-1">Save</Button>
        <Button size="sm" variant="ghost" onclick={() => (editing = false)} class="h-9 px-2">
          <X class="size-3.5" />
        </Button>
      </div>
    </div>
  {/if}
</div>
