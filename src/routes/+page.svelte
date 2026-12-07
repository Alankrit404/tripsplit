<script lang="ts">
  import {
    ArrowRight,
    BedDouble,
    Car,
    Check,
    CircleCheck,
    Link2,
    MapPin,
    PieChart,
    Receipt,
    Sparkles,
    Users,
    Wallet,
  } from "@lucide/svelte";
  import Logo from "$lib/components/Logo.svelte";
  import Badge from "$lib/components/Badge.svelte";

  let { data } = $props();

  const features = [
    {
      icon: MapPin,
      title: "Multi-stop routes",
      body: "Delhi → Jaipur → Ajmer → Pushkar → Udaipur, with a different travel mode for every leg. Insert a stop mid-trip and the whole group sees it.",
    },
    {
      icon: Users,
      title: "Late joiners, handled",
      body: "Someone joins on Day 4? They are never charged for Day 1. Admins can override a specific expense when the group agrees.",
    },
    {
      icon: Receipt,
      title: "Expenses in seconds",
      body: "Equal or exact splits, fixed costs entered upfront, and rounding that always adds up to the rupee.",
    },
    {
      icon: Wallet,
      title: "Live balances",
      body: "See exactly who paid, who consumed and who owes whom while the trip is still happening.",
    },
    {
      icon: PieChart,
      title: "Trip report",
      body: "Category donut, day-wise trend and a paid-versus-consumed breakdown, ready to screenshot for the group chat.",
    },
    {
      icon: Sparkles,
      title: "Settle in fewer payments",
      body: "A debt-simplification engine collapses circular IOUs and produces the minimum number of transactions.",
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Create the trip",
      body: "Add the route and share one link. Everyone joins from their phone — no app, no signup for invitees.",
    },
    {
      number: "02",
      title: "Log as you go",
      body: "Tap once to add a taxi, a hotel or a plate of kachoris. The split is calculated instantly and fairly.",
    },
    {
      number: "03",
      title: "Close and settle",
      body: "The report shows the damage by category and day, then tells everyone exactly who to pay and how much.",
    },
  ];
</script>

<svelte:head>
  <title>TripSplit — plan the trip, split the bill</title>
  <meta
    name="description"
    content="A collaborative group trip planner with multi-stop routes, late-joiner aware expense splitting and a minimum-transaction settlement."
  />
</svelte:head>

<div class="min-h-screen overflow-x-hidden">
  <header class="sticky top-0 z-40 border-b border-line/70 bg-sand/85 backdrop-blur">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <Logo />
      <nav class="hidden items-center gap-7 text-sm font-medium text-ink-soft md:flex">
        <a href="#features" class="transition hover:text-ink">Features</a>
        <a href="#how" class="transition hover:text-ink">How it works</a>
        <a href="#report" class="transition hover:text-ink">The report</a>
      </nav>
      <div class="flex items-center gap-2">
        {#if data.user}
          <a
            href="/dashboard"
            class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal px-4 text-sm font-semibold text-white transition hover:bg-teal-dark"
          >
            Your trips <ArrowRight class="size-4" />
          </a>
        {:else}
          <a
            href="/login"
            class="hidden h-10 items-center rounded-xl px-3 text-sm font-semibold text-ink-soft transition hover:text-ink sm:inline-flex"
          >
            Sign in
          </a>
          <a
            href="/signup"
            class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-ink/85"
          >
            Start a trip <ArrowRight class="size-4" />
          </a>
        {/if}
      </div>
    </div>
  </header>

  <main>
    <section class="relative">
      <div class="pointer-events-none absolute -right-24 top-8 size-80 rounded-full bg-teal-soft blur-3xl"></div>
      <div class="pointer-events-none absolute -left-24 top-40 size-72 rounded-full bg-coral-soft blur-3xl"></div>
      <div
        class="relative mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-24 lg:pt-20"
      >
        <div class="animate-rise">
          <Badge tone="teal" class="mb-5 gap-1.5 px-3 py-1.5 text-xs">
            <span class="size-1.5 rounded-full bg-teal"></span>
            Built for real group trips
          </Badge>
          <h1
            class="max-w-xl text-[2.65rem] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-6xl"
          >
            Great trips shouldn't end with{" "}
            <span class="font-display font-normal italic text-teal">awkward maths.</span>
          </h1>
          <p class="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-soft sm:text-base">
            TripSplit plans your multi-stop route, tracks every shared expense, handles
            friends who join late or leave early, and settles the group with the fewest
            possible payments.
          </p>
          <div class="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="/signup"
              class="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-teal px-5 text-sm font-semibold text-white shadow-lg shadow-teal/20 transition hover:bg-teal-dark"
            >
              Start planning free <ArrowRight class="size-4" />
            </a>
            <a
              href="/login"
              class="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-5 text-sm font-semibold text-ink transition hover:border-ink/20"
            >
              Sign in
            </a>
          </div>
          <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-soft">
            <span class="inline-flex items-center gap-1.5">
              <Check class="size-3.5 text-teal" /> Name + password, no email
            </span>
            <span class="inline-flex items-center gap-1.5">
              <Check class="size-3.5 text-teal" /> Mobile-first
            </span>
            <span class="inline-flex items-center gap-1.5">
              <Check class="size-3.5 text-teal" /> Free to use
            </span>
          </div>
        </div>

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
                <p class="font-display text-2xl leading-tight">Rajasthan Roadtrip</p>
              </div>
              <Badge tone="green" class="gap-1">
                <span class="size-1.5 rounded-full bg-emerald-500"></span> Active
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
                <p class="mt-1 text-xl font-semibold tracking-tight">₹37,350</p>
              </div>
              <div class="rounded-2xl border border-line p-3.5">
                <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                  Settle with
                </p>
                <p class="mt-1 text-xl font-semibold tracking-tight">4 payments</p>
              </div>
            </div>

            <div class="mt-4 space-y-1.5">
              {#each [
                { from: "Karan", to: "Aman", amount: "₹4,112.50" },
                { from: "Ishaan", to: "Aman", amount: "₹3,512.50" },
                { from: "Neha", to: "Aman", amount: "₹650" },
                { from: "Riya", to: "Aman", amount: "₹362.50" },
              ] as payment}
                <div
                  class="flex items-center justify-between rounded-xl bg-teal-soft/60 px-3 py-2"
                >
                  <div class="flex items-center gap-2 text-xs font-medium text-ink">
                    <span
                      class="grid size-6 place-items-center rounded-full bg-white text-[9px] font-bold text-teal"
                      >{payment.from[0]}</span
                    >
                    {payment.from} <ArrowRight class="size-3 text-ink-soft" /> {payment.to}
                  </div>
                  <span class="text-xs font-semibold text-teal-dark">{payment.amount}</span>
                </div>
              {/each}
            </div>
          </div>

          <div
            class="absolute -bottom-5 -left-3 flex items-center gap-2 rounded-2xl border border-line bg-white px-3.5 py-2.5 shadow-lg sm:-left-6"
          >
            <span class="grid size-8 place-items-center rounded-full bg-emerald-50 text-emerald-600"
              ><CircleCheck class="size-4" /></span
            >
            <div>
              <p class="text-[10px] uppercase tracking-wide text-ink-soft">Rounding</p>
              <p class="text-xs font-semibold">Every rupee accounted for</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="border-y border-line bg-white/60">
      <div
        class="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4"
      >
        {#each [
          { value: "Any number", label: "of stops and legs" },
          { value: "6 modes", label: "car, bus, train, flight, bike, walk" },
          { value: "0", label: "double-charged late joiners" },
          { value: "Min.", label: "number of settlement payments" },
        ] as stat}
          <div>
            <p class="text-lg font-semibold tracking-tight text-ink sm:text-xl">{stat.value}</p>
            <p class="mt-0.5 text-xs leading-snug text-ink-soft">{stat.label}</p>
          </div>
        {/each}
      </div>
    </section>

    <section id="features" class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
      <div class="max-w-2xl">
        <Badge tone="coral">Everything the group chat lacks</Badge>
        <h2 class="mt-4 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
          One place for the plan, the money and the{" "}
          <span class="font-display italic text-teal">maths.</span>
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
          Built around the messy reality of group travel: people join late, leave early,
          skip the museum, pay for the cab and forget the exact amount.
        </p>
      </div>
      <div class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each features as feature}
          {@const Icon = feature.icon}
          <div
            class="group rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/5"
          >
            <span
              class="grid size-10 place-items-center rounded-xl bg-teal-soft text-teal transition group-hover:bg-teal group-hover:text-white"
            >
              <Icon class="size-5" />
            </span>
            <h3 class="mt-4 text-[15px] font-semibold text-ink">{feature.title}</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-ink-soft">{feature.body}</p>
          </div>
        {/each}
      </div>
    </section>

    <section id="how" class="border-y border-line bg-ink text-white">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div class="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
              From first plan to final payment
            </p>
            <h2 class="mt-3 max-w-xl text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
              Three steps. No spreadsheets.
            </h2>
          </div>
          <p class="max-w-xs text-sm leading-relaxed text-white/60">
            Everyone uses the same live trip. No one has to be the unpaid accountant.
          </p>
        </div>
        <div class="mt-10 grid gap-4 md:grid-cols-3">
          {#each steps as step}
            <div class="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <span class="font-display text-3xl italic text-coral">{step.number}</span>
              <h3 class="mt-3 text-base font-semibold">{step.title}</h3>
              <p class="mt-1.5 text-sm leading-relaxed text-white/60">{step.body}</p>
            </div>
          {/each}
        </div>
      </div>
    </section>

    <section id="report" class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
      <div class="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <Badge tone="teal">End-of-trip report</Badge>
          <h2 class="mt-4 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            The numbers, finally{" "}
            <span class="font-display italic text-teal">making sense.</span>
          </h2>
          <p class="mt-4 text-sm leading-relaxed text-ink-soft sm:text-base">
            Total spend, who paid versus who consumed, category and day-wise breakdowns,
            plus a settlement plan with the minimum number of transactions. Download it,
            print it, or screenshot it for the group.
          </p>
          <ul class="mt-6 space-y-3">
            {#each [
              "Category donut and a day-by-day spending trend",
              "Paid vs consumed for every member, including those who left early",
              "Circular debts collapsed into the shortest payment list",
              "Every amount stored in paise, so totals never drift",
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
        <div class="rounded-3xl border border-line bg-white p-5 shadow-xl shadow-ink/5 sm:p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-[11px] uppercase tracking-[0.14em] text-ink-soft">Trip report</p>
              <p class="font-display text-2xl">Rajasthan Roadtrip</p>
            </div>
            <span
              class="rounded-full bg-coral-soft px-3 py-1 text-[11px] font-semibold text-[#b3423a]"
              >Closed</span
            >
          </div>
          <div class="mt-5 flex items-center justify-between rounded-2xl bg-ink p-4 text-white">
            <div>
              <p class="text-[10px] uppercase tracking-wide text-white/50">
                Total spent by 5 people
              </p>
              <p class="mt-1 text-2xl font-semibold">₹37,350</p>
            </div>
            <div class="text-right">
              <p class="text-[10px] uppercase tracking-wide text-white/50">Average</p>
              <p class="mt-1 text-lg font-semibold">₹7,470</p>
            </div>
          </div>
          <div class="mt-4 grid grid-cols-2 gap-4">
            <div class="rounded-2xl border border-line p-4">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                By category
              </p>
              <div class="mt-3 flex items-center gap-3">
                <div
                  class="relative size-20 shrink-0 rounded-full"
                  style="background: conic-gradient(#0f766e 0 45%, #f97316 45% 62%, #2563eb 62% 82%, #8b5cf6 82% 92%, #ec4899 92% 100%)"
                >
                  <div class="absolute inset-3 rounded-full bg-white"></div>
                </div>
                <div class="space-y-1 text-[10px] text-ink-soft">
                  <p>
                    <span class="mr-1 inline-block size-2 rounded-full bg-teal"></span>Stay
                  </p>
                  <p>
                    <span class="mr-1 inline-block size-2 rounded-full bg-orange-500"></span>Food
                  </p>
                  <p>
                    <span class="mr-1 inline-block size-2 rounded-full bg-blue-600"></span
                    >Transport
                  </p>
                </div>
              </div>
            </div>
            <div class="rounded-2xl border border-line p-4">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                By day
              </p>
              <div class="mt-3 flex h-20 items-end gap-1.5">
                {#each [42, 68, 35, 92, 58, 24] as height}
                  <div class="flex-1 rounded-t bg-teal/80" style={`height: ${height}%`}></div>
                {/each}
              </div>
              <div class="mt-1 flex justify-between text-[9px] text-ink-soft">
                <span>Dec 1</span><span>Dec 6</span>
              </div>
            </div>
          </div>
          <div class="mt-4 rounded-2xl border border-dashed border-teal/30 bg-teal-soft/40 p-4">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
              Settle in 4 payments
            </p>
            <div class="mt-2 space-y-1.5 text-xs text-ink">
              <p class="flex justify-between">
                <span>Karan → Aman</span><span class="font-semibold">₹4,112.50</span>
              </p>
              <p class="flex justify-between">
                <span>Ishaan → Aman</span><span class="font-semibold">₹3,512.50</span>
              </p>
              <p class="flex justify-between">
                <span>Neha → Aman</span><span class="font-semibold">₹650</span>
              </p>
              <p class="flex justify-between">
                <span>Riya → Aman</span><span class="font-semibold">₹362.50</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div
        class="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-teal to-teal-dark px-6 py-12 text-white sm:px-12 sm:py-16"
      >
        <div class="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/10"></div>
        <div
          class="pointer-events-none absolute -bottom-20 left-1/3 size-56 rounded-full bg-coral/20 blur-2xl"
        ></div>
        <div class="relative max-w-2xl">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
            No spreadsheet required
          </p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            Your next group trip deserves a{" "}
            <span class="font-display italic text-coral">better ending.</span>
          </h2>
          <p class="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
            Create a trip, invite the group with a code, and let TripSplit keep the route
            and the money in one place from the first payment to the last.
          </p>
          <div class="mt-7 flex flex-col gap-3 sm:flex-row">
            <a
              href="/signup"
              class="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-semibold text-teal transition hover:bg-white/90"
            >
              Start planning free <ArrowRight class="size-4" />
            </a>
            <a
              href="/login"
              class="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/20 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Sign in
            </a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="border-t border-line bg-white/60">
    <div
      class="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-ink-soft sm:flex-row sm:items-center sm:px-6"
    >
      <div class="flex items-center gap-3">
        <Logo />
        <span class="hidden sm:inline">Plan together. Settle fairly.</span>
      </div>
      <div class="flex items-center gap-5">
        <span class="inline-flex items-center gap-1.5"><Link2 class="size-3.5" /> Share one link</span>
        <span class="inline-flex items-center gap-1.5"><Car class="size-3.5" /> Every mode</span>
        <span class="inline-flex items-center gap-1.5"
          ><BedDouble class="size-3.5" /> Every cost</span
        >
      </div>
    </div>
  </footer>
</div>
