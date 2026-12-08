<script lang="ts">
  import { ArrowLeft, MapPin, Sparkles, Users } from "@lucide/svelte";
  import Logo from "$lib/components/Logo.svelte";
  import JoinForm from "$lib/components/JoinForm.svelte";

  let { data } = $props();
</script>

<svelte:head>
  <title>Join a trip · TripSplit</title>
</svelte:head>

<div class="min-h-screen">
  <header class="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
    <Logo />
    <a
      href={data.user ? "/dashboard" : "/"}
      class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
    >
      <ArrowLeft class="size-4" /> {data.user ? "Dashboard" : "Home"}
    </a>
  </header>

  <main
    id="main-content"
    class="mx-auto grid max-w-5xl gap-10 px-5 pb-20 pt-6 sm:px-6 lg:grid-cols-2 lg:items-center lg:pt-14"
  >
    <div>
      <span
        class="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1.5 text-xs font-semibold text-teal-dark"
      >
        <Users class="size-3.5" /> Joining a group trip
      </span>
      <h1 class="mt-4 font-display text-4xl leading-tight sm:text-5xl">
        Someone added you to the <span class="italic text-teal">trip.</span>
      </h1>
      <p class="mt-4 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
        Enter the code from the group chat. You'll see the route, who paid for what, and
        exactly whom to settle with at the end.
      </p>
      <div class="mt-6 space-y-2.5 text-sm text-ink">
        <p class="flex items-center gap-2.5">
          <MapPin class="size-4 text-coral" /> Your share starts from the moment you join
        </p>
        <p class="flex items-center gap-2.5">
          <Sparkles class="size-4 text-coral" /> No account needed — guests can join with
          just a name
        </p>
      </div>
    </div>

    <div class="rounded-3xl border border-line bg-white p-5 shadow-xl shadow-ink/5 sm:p-7">
      <h2 class="text-lg font-semibold">Join the trip</h2>
      <p class="mt-0.5 text-sm text-ink-soft">
        {data.code
          ? "Confirm the code and hop in."
          : "Ask the admin for the 6-character trip code."}
      </p>
      <div class="mt-6">
        <JoinForm initialCode={data.code} signedInName={data.user?.name ?? ""} />
      </div>
      <p class="mt-5 text-center text-xs text-ink-soft">
        {#if data.user}
          You can also join from your dashboard.
        {:else}
          Already have an account?{" "}
          <a href="/" class="font-semibold text-teal hover:underline">Sign in</a>
        {/if}
      </p>
    </div>
  </main>
</div>
