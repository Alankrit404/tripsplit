<script lang="ts">
  import { page } from "$app/state";
  import Logo from "$lib/components/Logo.svelte";
  import Button from "$lib/components/Button.svelte";

  const status = $derived(page.status);
  const message = $derived(
    page.error?.message === "Not Found" ? "We couldn't find that page." : page.error?.message,
  );
</script>

<svelte:head>
  <title>{status} · TripSplit</title>
</svelte:head>

<div class="grid min-h-screen place-items-center px-5">
  <div class="w-full max-w-md text-center">
    <div class="flex justify-center"><Logo /></div>
    <p class="mt-8 font-display text-6xl text-teal">{status}</p>
    <h1 class="mt-2 text-xl font-semibold text-ink">
      {status === 404 ? "This stop isn't on the route" : "Something went wrong"}
    </h1>
    <p class="mt-2 text-sm text-ink-soft">{message}</p>
    <div class="mt-6 flex justify-center gap-2">
      <a href="/">
        <Button variant="secondary">Back home</Button>
      </a>
      <a href="/dashboard">
        <Button>Your trips</Button>
      </a>
    </div>
  </div>
</div>
