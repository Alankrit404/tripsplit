<script lang="ts">
  import type { PageProps } from "./$types";
  import AuthShell from "$lib/components/AuthShell.svelte";

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Get started · TripSplit</title>
</svelte:head>

<AuthShell next={data.next} />