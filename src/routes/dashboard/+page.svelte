<script lang="ts">
  import type { PageProps } from "./$types";
  import { ArrowRight, MapPin, Plus, Ticket } from "@lucide/svelte";
  import { formatMoney } from "$lib/money";
  import Logo from "$lib/components/Logo.svelte";
  import AccountMenu from "$lib/components/AccountMenu.svelte";
  import JoinCodeCard from "$lib/components/JoinCodeCard.svelte";
  import TripCard from "$lib/components/TripCard.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Card from "$lib/components/Card.svelte";
  import Modal from "$lib/components/Modal.svelte";
  import ThemeSwitcher from "$lib/components/ThemeSwitcher.svelte";

  let { data }: PageProps = $props();

  let joinOpen = $state(false);

  const active = $derived(data.summaries.filter((trip) => trip.status === "active"));
  const closed = $derived(data.summaries.filter((trip) => trip.status === "closed"));
  const totalTracked = $derived(
    data.summaries.reduce((acc, trip) => acc + trip.totalMinor, 0),
  );
  const firstName = $derived(data.user.name.split(" ")[0]);
</script>

<svelte:head>
  <title>Your trips · TripSplit</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="min-h-screen">
  <header class="sticky top-0 z-40 border-b border-line/70 bg-sand/85 backdrop-blur">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <Logo />
      <div class="flex items-center gap-2.5">
        <a
          href="/trips/new"
          class="inline-flex size-10 items-center justify-center rounded-xl bg-teal text-white transition hover:bg-teal-dark"
          aria-label="New trip"
          title="New trip"
        >
          <Plus class="size-4" />
        </a>
        <ThemeSwitcher inline />
        <AccountMenu
          name={data.user.name}
          avatarColor={data.user.avatarColor}
          upiId={data.user.upiId}
        />
      </div>
    </div>
  </header>

  {#snippet tripActions()}
    <div class="flex flex-nowrap items-center justify-center gap-2 sm:gap-3">
      <a
        href="/trips/new"
        class="inline-flex h-11 items-center gap-1.5 rounded-xl bg-teal px-3 text-xs font-semibold text-white transition hover:bg-teal-dark sm:gap-2 sm:px-4 sm:text-sm"
      >
        Create a trip <ArrowRight class="size-4 shrink-0" />
      </a>
      <button
        type="button"
        onclick={() => (joinOpen = true)}
        class="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-semibold text-ink transition hover:border-ink/20 sm:gap-2 sm:px-4 sm:text-sm"
      >
        <Ticket class="size-4 shrink-0 text-teal" /> Join with code
      </button>
    </div>
  {/snippet}

  <main id="main-content" class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
          Dashboard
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
      <Card class="relative mt-8 overflow-hidden p-7 text-center sm:p-9">
        <div
          class="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-teal-soft blur-2xl"
        ></div>
        <span
          class="mx-auto grid size-12 place-items-center rounded-2xl bg-teal text-white shadow-lg shadow-teal/25"
        >
          <MapPin class="size-6" />
        </span>
        <h2 class="mt-5 font-display text-2xl sm:text-3xl">Plan your first trip</h2>
        <p class="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
          Give it a name and dates. TripSplit creates the first and last stop, then you
          and your friends add everything in between.
        </p>
        <div class="mt-6">{@render tripActions()}</div>
      </Card>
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

      <div class="mt-9 text-center">
        {@render tripActions()}
      </div>
    {/if}

    <Modal
      open={joinOpen}
      onClose={() => (joinOpen = false)}
      title="Join with code"
      description="Enter the 6-character code from the group chat to hop into the trip."
      size="sm"
    >
      <JoinCodeCard />
    </Modal>
  </main>
</div>
