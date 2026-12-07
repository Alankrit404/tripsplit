<script lang="ts">
  import { ArrowLeft, Check, Receipt, Wallet } from "@lucide/svelte";
  import Logo from "$lib/components/Logo.svelte";
  import LoginForm from "$lib/components/LoginForm.svelte";

  let { data } = $props();
</script>

<svelte:head>
  <title>Sign in · TripSplit</title>
</svelte:head>

<div class="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
  <aside
    class="relative hidden overflow-hidden bg-ink p-10 text-white lg:flex lg:flex-col lg:justify-between"
  >
    <div class="pointer-events-none absolute -right-24 top-10 size-80 rounded-full bg-teal/30 blur-3xl"></div>
    <div
      class="pointer-events-none absolute -bottom-24 -left-12 size-72 rounded-full bg-coral/25 blur-3xl"
    ></div>
    <Logo class="relative [&_span]:text-white" />
    <div class="relative max-w-md">
      <p class="font-display text-4xl leading-tight">
        The trip was <span class="italic text-coral">great.</span>
        <br />
        The maths shouldn't be the hard part.
      </p>
      <ul class="mt-8 space-y-4 text-sm text-white/70">
        <li class="flex items-start gap-3">
          <span
            class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-coral"
            ><Receipt class="size-3.5" /></span
          >
          Multi-stop routes and every shared expense in one live trip
        </li>
        <li class="flex items-start gap-3">
          <span
            class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-coral"
            ><Wallet class="size-3.5" /></span
          >
          Fair splits for friends who join late or leave early
        </li>
        <li class="flex items-start gap-3">
          <span
            class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-coral"
            ><Check class="size-3.5" /></span
          >
          Settled with the fewest possible payments
        </li>
      </ul>
    </div>
    <p class="relative text-xs text-white/40">
      One shared ledger for routes, expenses and settlements.
    </p>
  </aside>

  <main class="flex flex-col px-5 py-8 sm:px-10">
    <div class="flex items-center justify-between">
      <Logo class="lg:hidden" />
      <a
        href="/"
        class="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
      >
        <ArrowLeft class="size-4" /> Home
      </a>
    </div>
    <div class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
      <h1 class="font-display text-4xl">Welcome back</h1>
      <p class="mt-1.5 text-sm text-ink-soft">
        Sign in to pick up your trips where you left them.
      </p>
      <div class="mt-8">
        <LoginForm next={data.next} />
      </div>
    </div>
    <p class="text-center text-xs text-ink-soft">
      Your name is your login. No email required.
    </p>
  </main>
</div>
