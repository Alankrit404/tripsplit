<script lang="ts">
  import { ArrowRight, CalendarDays, MapPin, Route } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { inputClass, selectClass, labelClass } from "$lib/ui";
  import Button from "$lib/components/Button.svelte";

  const CURRENCIES = [
    { value: "INR", label: "₹ Indian Rupee (INR)" },
    { value: "USD", label: "$ US Dollar (USD)" },
    { value: "EUR", label: "€ Euro (EUR)" },
    { value: "GBP", label: "£ British Pound (GBP)" },
    { value: "AED", label: "د.إ UAE Dirham (AED)" },
    { value: "SGD", label: "S$ Singapore Dollar (SGD)" },
  ];

  function defaultDates() {
    const start = new Date();
    start.setDate(start.getDate() + 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 4);
    const fmt = (date: Date) =>
      new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(date);
    return { start: fmt(start), end: fmt(end) };
  }

  const initial = defaultDates();
  let name = $state("");
  let origin = $state("");
  let destination = $state("");
  let startDate = $state(initial.start);
  let endDate = $state(initial.end);
  let currency = $state("INR");
  let loading = $state(false);

  const valid = $derived(
    name.trim() !== "" &&
      origin.trim() !== "" &&
      destination.trim() !== "" &&
      endDate >= startDate,
  );

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (endDate < startDate) {
      toast.error("The end date must be on or after the start date");
      return;
    }
    loading = true;
    try {
      const result = await api<{ tripId: string }>("/api/trips", {
        method: "POST",
        body: JSON.stringify({ name, origin, destination, startDate, endDate, currency }),
      });
      toast.success("Trip created — now invite the group");
      await goto(`/trips/${result.tripId}`, { invalidateAll: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the trip");
      loading = false;
    }
  }
</script>

<form onsubmit={submit} class="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
  <div class="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
    <div class="space-y-5">
      <div>
        <label for="trip-name" class={labelClass}>Trip name</label>
        <input
          id="trip-name"
          required
          maxlength={80}
          placeholder="Rajasthan Roadtrip"
          class={inputClass}
          bind:value={name}
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="origin" class={labelClass}>Starting point</label>
          <div class="relative">
            <MapPin class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-teal" />
            <input
              id="origin"
              required
              maxlength={80}
              placeholder="Delhi"
              class={`${inputClass} pl-9`}
              bind:value={origin}
            />
          </div>
        </div>
        <div>
          <label for="destination" class={labelClass}>Final stop</label>
          <div class="relative">
            <MapPin class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-coral" />
            <input
              id="destination"
              required
              maxlength={80}
              placeholder="Udaipur"
              class={`${inputClass} pl-9`}
              bind:value={destination}
            />
          </div>
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between">
          <span class={labelClass}>Trip dates</span>
          <span class="mb-1.5 inline-flex items-center gap-1 text-[11px] text-ink-soft">
            <CalendarDays class="size-3" /> You can add stops later
          </span>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <input
            type="date"
            required
            aria-label="Start date"
            class={inputClass}
            bind:value={startDate}
            onchange={() => {
              if (startDate > endDate) endDate = startDate;
            }}
          />
          <input
            type="date"
            required
            aria-label="End date"
            min={startDate}
            class={inputClass}
            bind:value={endDate}
          />
        </div>
      </div>

      <div>
        <label for="currency" class={labelClass}>Currency</label>
        <select id="currency" class={selectClass} bind:value={currency}>
          {#each CURRENCIES as option (option.value)}
            <option value={option.value}>{option.label}</option>
          {/each}
        </select>
        <p class="mt-1.5 text-xs text-ink-soft">
          Amounts are stored in the smallest unit, so totals always add up exactly.
        </p>
      </div>

      <div class="flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
        <Button type="submit" size="lg" loading={loading} disabled={!valid} class="flex-1">
          Create trip <ArrowRight class="size-4" />
        </Button>
        <a
          href="/dashboard"
          class="inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-ink-soft transition hover:bg-ink/5 hover:text-ink"
        >
          Cancel
        </a>
      </div>
    </div>
  </div>

  <div class="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
      Route preview
    </p>
    <div class="mt-5">
      <div class="flex items-start gap-3">
        <span class="mt-1 grid size-3 shrink-0 place-items-center rounded-full bg-teal">
          <span class="size-1 rounded-full bg-white"></span>
        </span>
        <div>
          <p class="text-sm font-semibold">{origin || "Starting point"}</p>
          <p class="text-xs text-ink-soft">Day 1 · depart</p>
        </div>
      </div>
      <div class="my-2 ml-[5px] h-10 border-l-2 border-dashed border-teal/25"></div>
      <div class="flex items-start gap-3">
        <span class="mt-1 grid size-3 shrink-0 place-items-center rounded-full border-2 border-coral bg-white">
          <span class="size-1 rounded-full bg-coral"></span>
        </span>
        <div>
          <p class="text-sm font-semibold">{destination || "Final stop"}</p>
          <p class="text-xs text-ink-soft">Last day · return</p>
        </div>
      </div>
    </div>

    <div class="mt-6 rounded-xl bg-teal-soft/60 p-4">
      <div class="flex items-center gap-2 text-sm font-semibold text-teal-dark">
        <Route class="size-4" /> Add stops after creating
      </div>
      <p class="mt-1 text-xs leading-relaxed text-teal-dark/80">
        Jaipur, Ajmer, Pushkar — insert any number of stops between the two ends, reorder
        them, and set a different travel mode for every leg.
      </p>
    </div>

    <div class="mt-4 rounded-xl border border-line p-4">
      <p class="text-xs font-semibold">What happens next</p>
      <ol class="mt-2 space-y-1.5 text-xs leading-relaxed text-ink-soft">
        <li>1. You are the admin. Share the 7-character trip code.</li>
        <li>2. Everyone joins from their phone — accounts are optional.</li>
        <li>3. Log expenses as you go. The ledger handles late joiners.</li>
      </ol>
    </div>
  </div>
</form>
