<script lang="ts">
  import type { PageProps } from "./$types";
  import TripShell from "$lib/components/trip/TripShell.svelte";

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>{data.state.trip.name} · TripSplit</title>
</svelte:head>

<TripShell initialState={data.state} />
