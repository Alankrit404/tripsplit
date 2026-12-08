<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import Logo from "$lib/components/Logo.svelte";
  import NewTripForm from "$lib/components/NewTripForm.svelte";
</script>

<svelte:head>
  <title>Plan a trip · TripSplit</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="min-h-screen">
  <header class="border-b border-line/70 bg-sand/85">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <Logo />
      <a
        href="/dashboard"
        class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
      >
        <ArrowLeft class="size-4" /> Dashboard
      </a>
    </div>
  </header>
  <main id="main-content" class="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
    <div class="max-w-2xl">
      <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
        New trip
      </p>
      <h1 class="mt-1.5 font-display text-4xl leading-tight sm:text-5xl">
        Give the trip a <span class="italic text-teal">name.</span>
      </h1>
      <p class="mt-3 text-sm leading-relaxed text-ink-soft">
        Start with the two ends of the trip. You can add stops, change travel modes and
        invite the group as soon as it exists.
      </p>
    </div>
    <div class="mt-8">
      <NewTripForm />
    </div>
  </main>
</div>
