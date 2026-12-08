<script lang="ts">
  import { ArrowRight, Check, Receipt, Wallet } from "@lucide/svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Logo from "$lib/components/Logo.svelte";
  import LoginForm from "$lib/components/LoginForm.svelte";
  import SignupForm from "$lib/components/SignupForm.svelte";

  let {
    mode = "signup" as "signup" | "login",
    next = "/dashboard",
    startOpen = false,
  }: {
    mode?: "signup" | "login";
    next?: string;
    startOpen?: boolean;
  } = $props();

  // Seeded once from props: each route mounts a fresh shell.
  // svelte-ignore state_referenced_locally
  let panelOpen = $state(startOpen);
  // svelte-ignore state_referenced_locally
  let form = $state<"signup" | "login">(mode);

  function openPanel() {
    if (panelOpen) {
      // Replay the slide so the button still does something visible.
      panelOpen = false;
      window.setTimeout(() => (panelOpen = true), 450);
      return;
    }
    panelOpen = true;
  }
</script>

<main id="main-content" class="relative min-h-screen">
  <!-- Marketing: covers the full page width until "Get started" is clicked. -->
  <aside
    class="relative flex min-h-screen flex-col justify-between overflow-x-hidden overflow-y-auto bg-ink p-6 text-white sm:p-10"
  >
    <div
      class="pointer-events-none absolute -right-24 top-10 size-80 rounded-full bg-teal/30 blur-3xl"
    ></div>
    <div
      class="pointer-events-none absolute -bottom-24 -left-12 size-72 rounded-full bg-coral/25 blur-3xl"
    ></div>
    <Logo class="relative [&_span]:text-white" />
    <div class="relative max-w-md py-10">
      <p class="font-display text-4xl leading-tight">
        The trip was <span class="italic text-accent-on-dark">great.</span>
        <br />
        The maths shouldn't be the hard part.
      </p>
      <ul class="mt-8 space-y-4 text-sm text-on-primary/70">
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
      <button
        type="button"
        onclick={openPanel}
        class="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-ink shadow-lg shadow-black/25 transition hover:bg-white/90 active:scale-[0.98]"
      >
        Get started <ArrowRight class="size-4" />
      </button>
    </div>
    <div class="relative max-w-md mt-10">
      <div class="relative animate-rise lg:pl-4" style="animation-delay: 120ms">
        <div
          class="absolute -inset-4 -z-10 rounded-[36px] bg-gradient-to-br from-teal/10 via-transparent to-coral/10 blur-2xl"
        ></div>
        <div
          class="rounded-[28px] border border-line bg-white p-5 shadow-[0_30px_80px_-40px_rgba(20,35,31,0.45)] sm:p-6"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                Sample trip
              </p>
              <p class="font-display text-2xl leading-tight text-ink">Rajasthan Roadtrip</p>
            </div>
            <Badge tone="green" class="gap-1">
              <span class="size-1.5 rounded-full bg-primary"></span> Active
            </Badge>
          </div>

          <div class="mt-5 rounded-2xl bg-sand/80 p-4">
            <div class="flex items-center justify-between text-[11px] font-medium text-ink-soft">
              <span>1 – 6 Dec</span>
              <span>5 friends</span>
            </div>
            <div class="mt-4 flex items-center">
              {#each ["Delhi", "Jaipur", "Ajmer", "Pushkar", "Udaipur"] as stop, index}
                <div class="flex flex-1 items-center last:flex-none">
                  <div class="flex flex-col items-center gap-1.5">
                    <span
                      class={`grid size-3 place-items-center rounded-full ${index === 0 ? "bg-teal" : "border-2 border-teal/40 bg-white"}`}
                    >
                      {#if index === 0}
                        <span class="size-1 rounded-full bg-white"></span>
                      {/if}
                    </span>
                    <span class="text-[10px] font-semibold text-ink">{stop}</span>
                  </div>
                  {#if index < 4}
                    <div class="mx-1 mb-4 flex-1 border-t-2 border-dashed border-teal/25"></div>
                  {/if}
                </div>
              {/each}
            </div>
            <div class="mt-4 flex flex-wrap gap-1.5">
              <span class="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-ink-soft"
                >🚆 train</span
              >
              <span class="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-ink-soft"
                >🚗 cab</span
              >
              <span class="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-ink-soft"
                >🏍️ bike</span
              >
              <span class="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-ink-soft"
                >🚌 bus</span
              >
            </div>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-3">
            <div class="rounded-2xl border border-line p-3.5">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                Total spend
              </p>
              <p class="mt-1 text-xl font-semibold tracking-tight text-ink">₹37,350</p>
            </div>
            <div class="rounded-2xl border border-line p-3.5">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                Settle with
              </p>
              <p class="mt-1 text-xl font-semibold tracking-tight text-ink">4 payments</p>
            </div>
          </div>

          <div class="mt-4 space-y-1.5">
            {#each [
              { from: "Karan", to: "Aman", amount: "₹4,112.50" },
              { from: "Ishaan", to: "Aman", amount: "₹3,512.50" },
              { from: "Neha", to: "Aman", amount: "₹650" },
              { from: "Riya", to: "Aman", amount: "₹362.50" },
            ] as payment}
              <div class="flex items-center justify-between rounded-xl bg-teal-soft/60 px-3 py-2">
                <div class="flex items-center gap-2 text-xs font-medium text-ink">
                  <span
                    class="grid size-6 place-items-center rounded-full bg-white text-[9px] font-bold text-teal"
                    >{payment.from[0]}</span
                  >
                  {payment.from} <ArrowRight class="size-3 text-ink-soft" /> {payment.to}
                </div>
                <span class="text-xs font-semibold text-ink">{payment.amount}</span>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </aside>

  <!-- Auth panel: slides in from the right edge — half the screen on desktop, full screen on mobile. -->
  <!-- The transition is inline because the global `* { transition }` rule in app.css is unlayered
       and would otherwise override Tailwind's `transition-*` utilities. -->
  <section
    inert={!panelOpen}
    class="fixed inset-y-0 right-0 z-30 w-full transform overflow-y-auto bg-surface lg:w-1/2"
    style="transition: translate 500ms cubic-bezier(0.22, 1, 0.36, 1)"
    class:translate-x-full={!panelOpen}
    class:translate-x-0={panelOpen}
  >
    <div class="flex min-h-full flex-col px-5 py-8 sm:px-10">
      <div class="flex items-center justify-between">
        <Logo class="lg:hidden" />
      </div>
      <div class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        {#if form === "signup"}
          <h1 class="font-display text-4xl">Create account</h1>
          <p class="mt-1.5 text-sm text-ink-soft">
            Join TripSplit and start splitting with your group.
          </p>
          <div class="mt-8">
            <SignupForm onSwitch={() => (form = "login")} />
          </div>
        {:else}
          <h1 class="font-display text-4xl">Welcome back</h1>
          <p class="mt-1.5 text-sm text-ink-soft">
            Sign in to pick up your trips where you left them.
          </p>
          <div class="mt-8">
            <LoginForm {next} onSwitch={() => (form = "signup")} />
          </div>
        {/if}
      </div>
    </div>
  </section>
</main>