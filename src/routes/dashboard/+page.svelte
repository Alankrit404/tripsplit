<script lang="ts">
  import type { PageProps } from "./$types";
  import { ArrowRight, MapPin, Plus, Wallet } from "@lucide/svelte";
  import { formatMoney } from "$lib/money";
  import Logo from "$lib/components/Logo.svelte";
  import AccountMenu from "$lib/components/AccountMenu.svelte";
  import JoinCodeCard from "$lib/components/JoinCodeCard.svelte";
  import TripCard from "$lib/components/TripCard.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Card from "$lib/components/Card.svelte";

  let { data }: PageProps = $props();

  const active = $derived(data.summaries.filter((trip) => trip.status === "active"));
  const closed = $derived(data.summaries.filter((trip) => trip.status === "closed"));
  const totalTracked = $derived(
    data.summaries.reduce((acc, trip) => acc + trip.totalMinor, 0),
  );
  const firstName = $derived(data.user.name.split(" ")[0]);
</script>

<svelte:head>
  <title>Your trips · TripSplit</title>
</svelte:head>

<div class="min-h-screen">
  <header class="sticky top-0 z-40 border-b border-line/70 bg-sand/85 backdrop-blur">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <Logo />
      <div class="flex items-center gap-2.5">
        <a
          href="/trips/new"
          class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal px-4 text-sm font-semibold text-white transition hover:bg-teal-dark"
        >
          <Plus class="size-4" /> <span class="hidden sm:inline">New trip</span>
          <span class="sm:hidden">New</span>
        </a>
        <AccountMenu name={data.user.name} avatarColor={data.user.avatarColor} />
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
          Your dashboard
        </p>
        <h1 class="mt-1.5 font-display text-4xl leading-tight sm:text-5xl">
          Hey {firstName}, where to <span class="italic text-teal">next?</span>
        </h1>
        <p class="mt-2 text-sm text-ink-soft">
          {#if data.summaries.length === 0}
            One shared trip keeps the plan and the money in the same place.
          {:else}
            {data.summaries.length}
            {data.summaries.length === 1 ? "trip" : "trips"} tracked ·{" "}
            {formatMoney(totalTracked)} in shared expenses.
          {/if}
        </p>
      </div>
      <a
        href="/trips/new"
        class="hidden h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition hover:border-ink/20 sm:inline-flex"
      >
        <Plus class="size-4 text-teal" /> Plan a trip
      </a>
    </div>

    {#if data.summaries.length === 0}
      <div class="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card class="relative overflow-hidden p-7 sm:p-9">
          <div
            class="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-teal-soft blur-2xl"
          ></div>
          <span
            class="grid size-12 place-items-center rounded-2xl bg-teal text-white shadow-lg shadow-teal/25"
          >
            <MapPin class="size-6" />
          </span>
          <h2 class="mt-5 font-display text-2xl sm:text-3xl">Plan your first trip</h2>
          <p class="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
            Give it a name and dates. TripSplit creates the first and last stop, then you
            and your friends add everything in between.
          </p>
          <a
            href="/trips/new"
            class="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-teal px-4 text-sm font-semibold text-white transition hover:bg-teal-dark"
          >
            Create a trip <ArrowRight class="size-4" />
          </a>
        </Card>
        <Card class="p-6">
          <div class="flex items-center gap-2 text-sm font-semibold">
            <Wallet class="size-4 text-teal" /> Fair from the first day
          </div>
          <p class="mt-1.5 text-sm leading-relaxed text-ink-soft">
            Late joiners are only charged from the day they join. People who leave early
            stop being charged. Every split adds up to the rupee.
          </p>
          <a
            href="/trips/new"
            class="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline"
          >
            Plan a trip <ArrowRight class="size-3.5" />
          </a>
        </Card>
      </div>
    {:else}
      <section class="mt-7">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-ink">Active trips</h2>
          <Badge tone="green">{active.length} active</Badge>
        </div>
        <div class="grid gap-4 md:grid-cols-2">
          {#each active as trip (trip.id)}
            <TripCard {trip} />
          {/each}
          <a
            href="/trips/new"
            class="group flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-ink/15 bg-white/40 p-6 text-center transition hover:border-teal/40 hover:bg-white"
          >
            <span
              class="grid size-10 place-items-center rounded-xl bg-white text-teal shadow-sm transition group-hover:bg-teal group-hover:text-white"
            >
              <Plus class="size-5" />
            </span>
            <p class="mt-3 text-sm font-semibold">Start another trip</p>
            <p class="mt-0.5 text-xs text-ink-soft">A weekend counts.</p>
          </a>
        </div>
      </section>

      {#if closed.length > 0}
        <section class="mt-9">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-sm font-semibold text-ink">Closed trips</h2>
            <Badge>{closed.length} archived</Badge>
          </div>
          <div class="grid gap-4 md:grid-cols-2">
            {#each closed as trip (trip.id)}
              <TripCard {trip} />
            {/each}
          </div>
        </section>
      {/if}
    {/if}

    <div class="mt-9 grid gap-4 md:grid-cols-2">
      <Card class="p-5">
        <h3 class="text-sm font-semibold">Have a code?</h3>
        <p class="mt-0.5 text-xs text-ink-soft">Join the trip someone already planned.</p>
        <div class="mt-3">
          <JoinCodeCard />
        </div>
      </Card>
      <Card class="flex items-center justify-between gap-4 p-5">
        <div>
          <h3 class="text-sm font-semibold">Settle up in fewer payments</h3>
          <p class="mt-0.5 text-xs leading-relaxed text-ink-soft">
            TripSplit collapses circular debts, so the group needs the fewest possible
            transfers.
          </p>
        </div>
        <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-soft text-teal">
          <Wallet class="size-5" />
        </span>
      </Card>
    </div>
  </main>
</div>
