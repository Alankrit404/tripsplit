<script lang="ts">
  import { ArrowLeft, Check } from "@lucide/svelte";
  import Logo from "$lib/components/Logo.svelte";
  import SignupForm from "$lib/components/SignupForm.svelte";
</script>

<svelte:head>
  <title>Create account · TripSplit</title>
</svelte:head>

<div class="min-h-screen">
  <header class="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
    <Logo />
    <a href="/login" class="text-sm font-semibold text-ink-soft transition hover:text-ink">
      Sign in
    </a>
  </header>
  <main
    class="mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-6 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:pt-12"
  >
    <div class="max-w-md">
      <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-coral">Start here</p>
      <h1 class="mt-3 font-display text-4xl leading-tight sm:text-5xl">
        Plan the trip.
        <br />
        <span class="italic text-teal">We'll do the maths.</span>
      </h1>
      <p class="mt-4 text-sm leading-relaxed text-ink-soft sm:text-base">
        Create one shared trip, invite the group with a code, and log expenses as they
        happen. Everyone sees the same live balance — no spreadsheets, no "I'll settle
        you later".
      </p>
      <ul class="mt-7 space-y-3">
        {#each [
          "Unlimited stops and travel legs",
          "Late joiners are only charged from the day they join",
          "Exact or equal splits, rounded to the paisa",
          "A final report you can screenshot for the group chat",
        ] as item}
          <li class="flex items-start gap-2.5 text-sm text-ink">
            <span
              class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-teal-soft text-teal"
              ><Check class="size-3" /></span
            >
            {item}
          </li>
        {/each}
      </ul>
    </div>

    <div class="rounded-3xl border border-line bg-white p-5 shadow-xl shadow-ink/5 sm:p-7">
      <h2 class="text-lg font-semibold">Create your account</h2>
      <p class="mt-0.5 text-sm text-ink-soft">It takes about 20 seconds.</p>
      <div class="mt-6">
        <SignupForm />
      </div>
    </div>
  </main>
  <footer class="border-t border-line py-6">
    <div
      class="mx-auto flex max-w-6xl items-center justify-between px-5 text-xs text-ink-soft sm:px-6"
    >
      <span>TripSplit · GDG IIT Patna</span>
      <a href="/" class="inline-flex items-center gap-1 hover:text-ink">
        <ArrowLeft class="size-3.5" /> Back home
      </a>
    </div>
  </footer>
</div>
