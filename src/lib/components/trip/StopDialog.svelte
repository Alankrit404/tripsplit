<script lang="ts">
  import { MapPin, Route, Search } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { fromDateTimeInput, toDateTimeInput } from "$lib/format";
  import type { StateStop, TripState } from "$lib/types";
  import { inputClass, selectClass, labelClass } from "$lib/ui";
  import Button from "$lib/components/Button.svelte";
  import Modal from "$lib/components/Modal.svelte";

  type GeoResult = { name: string; label: string; lat: number; lng: number };

  let {
    open,
    onClose,
    tripState,
    stop,
    refresh,
  }: {
    open: boolean;
    onClose: () => void;
    tripState: TripState;
    stop: StateStop | null;
    refresh: () => Promise<unknown>;
  } = $props();

  let name = $state("");
  let notes = $state("");
  let arriveAt = $state("");
  let departAt = $state("");
  let lat = $state<number | null>(null);
  let lng = $state<number | null>(null);
  let position = $state(0);
  let results = $state<GeoResult[]>([]);
  let searching = $state(false);
  let showResults = $state(false);
  let saving = $state(false);
  let lastOpen = false;

  $effect(() => {
    if (open && !lastOpen) {
      lastOpen = true;
      if (stop) {
        name = stop.name;
        notes = stop.notes ?? "";
        arriveAt = toDateTimeInput(stop.arriveAt);
        departAt = toDateTimeInput(stop.departAt);
        lat = stop.lat;
        lng = stop.lng;
        position = stop.position;
      } else {
        name = "";
        notes = "";
        arriveAt = "";
        departAt = "";
        lat = null;
        lng = null;
        position = tripState.stops.length;
      }
      results = [];
      showResults = false;
      saving = false;
    }
    if (!open) lastOpen = false;
  });

  $effect(() => {
    const query = name.trim();
    const active = open && showResults;
    if (!active) return;
    if (query.length < 2) {
      results = [];
      return;
    }
    searching = true;
    const handle = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
        const payload = (await response.json()) as { results?: GeoResult[] };
        results = payload.results ?? [];
      } catch {
        results = [];
      } finally {
        searching = false;
      }
    }, 350);
    return () => window.clearTimeout(handle);
  });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    saving = true;
    try {
      const payload = {
        name: name.trim(),
        notes: notes.trim() || null,
        arriveAt: arriveAt ? fromDateTimeInput(arriveAt) : null,
        departAt: departAt ? fromDateTimeInput(departAt) : null,
        lat,
        lng,
      };
      if (stop) {
        await api(`/api/trips/${tripState.trip.id}/stops/${stop.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("Stop updated");
      } else {
        await api(`/api/trips/${tripState.trip.id}/stops`, {
          method: "POST",
          body: JSON.stringify({ ...payload, position }),
        });
        toast.success(`${name.trim()} added to the route`);
      }
      await refresh();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the stop");
      saving = false;
    }
  }

  function chooseResult(result: GeoResult) {
    name = result.name;
    lat = result.lat;
    lng = result.lng;
    showResults = false;
    results = [];
  }
</script>

<Modal
  {open}
  {onClose}
  title={stop ? `Edit ${stop.name}` : "Add a stop"}
  description={stop
    ? "Update the name, timing or notes for this stop."
    : "Search for a place to pin it on the map, then drop it into the route."}
>
  <form id="stop-form" onsubmit={submit} class="space-y-4">
    <div>
      <label for="stop-name" class={labelClass}>Place name</label>
      <div class="relative">
        <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
        <input
          id="stop-name"
          required
          maxlength={80}
          autocomplete="off"
          placeholder="Jaipur"
          class={`${inputClass} pl-9`}
          bind:value={name}
          oninput={() => {
            showResults = true;
            lat = null;
            lng = null;
          }}
          onfocus={() => (showResults = true)}
        />
        {#if showResults && (searching || results.length > 0)}
          <div
            class="absolute left-0 right-0 top-12 z-20 max-h-56 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-xl"
          >
            {#if searching && results.length === 0}
              <p class="px-3 py-2 text-xs text-ink-soft">Searching…</p>
            {/if}
            {#each results as result (`${result.lat}-${result.lng}-${result.label}`)}
              <button
                type="button"
                onclick={() => chooseResult(result)}
                class="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-sand"
              >
                <MapPin class="mt-0.5 size-3.5 shrink-0 text-teal" />
                <span>
                  <span class="block text-xs font-medium text-ink">{result.name}</span>
                  <span class="block text-[10px] leading-snug text-ink-soft">{result.label}</span>
                </span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
      {#if lat !== null && lng !== null}
        <p class="mt-1.5 flex items-center gap-1 text-[11px] text-teal">
          <MapPin class="size-3" /> Pinned at {lat.toFixed(3)}, {lng.toFixed(3)}
          <button
            type="button"
            onclick={() => {
              lat = null;
              lng = null;
            }}
            class="ml-1 text-ink-soft underline-offset-2 hover:underline"
          >
            clear
          </button>
        </p>
      {:else}
        <p class="mt-1.5 text-[11px] text-ink-soft">
          Pick a search result to show it on the map. You can still add the stop without one.
        </p>
      {/if}
    </div>

    {#if !stop}
      <div>
        <label for="stop-position" class={labelClass}>Where in the route?</label>
        <select id="stop-position" class={selectClass} bind:value={position}>
          <option value={0}>At the very beginning</option>
          {#each tripState.stops as routeStop, index (routeStop.id)}
            <option value={index + 1}>
              After {routeStop.name}{index === tripState.stops.length - 1 ? " (at the end)" : ""}
            </option>
          {/each}
        </select>
      </div>
    {/if}

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label for="stop-arrive" class={labelClass}>Arrive (optional)</label>
        <input id="stop-arrive" type="datetime-local" class={inputClass} bind:value={arriveAt} />
      </div>
      <div>
        <label for="stop-depart" class={labelClass}>Leave (optional)</label>
        <input id="stop-depart" type="datetime-local" class={inputClass} bind:value={departAt} />
      </div>
    </div>

    <div>
      <label for="stop-notes" class={labelClass}>Notes (optional)</label>
      <textarea
        id="stop-notes"
        maxlength={300}
        placeholder="Sunset at the ghats, scooter rentals nearby…"
        class="min-h-16 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/50 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/15"
        bind:value={notes}
      ></textarea>
    </div>

    <p class="flex items-center gap-1.5 rounded-lg bg-sand/80 px-3 py-2 text-[11px] text-ink-soft">
      <Route class="size-3.5 shrink-0" />
      Adding a stop rewires the journey legs automatically. Set the travel mode on the route
      after saving.
    </p>
  </form>

  {#snippet footer()}
    <div class="flex justify-end gap-2">
      <Button variant="secondary" onclick={onClose} disabled={saving}>Cancel</Button>
      <Button type="submit" form="stop-form" loading={saving}>
        <MapPin class="size-4" /> {stop ? "Save stop" : "Add stop"}
      </Button>
    </div>
  {/snippet}
</Modal>
