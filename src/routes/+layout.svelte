<script lang="ts">
  import "../app.css";
  import "leaflet/dist/leaflet.css";
  import { Toaster } from "svelte-sonner";
  import { page } from "$app/state";

  let { children } = $props();

  const description =
    "TripSplit plans multi-stop group trips, splits shared expenses fairly when friends join late or leave early, and settles everyone with the fewest UPI payments.";
  const canonical = $derived(`${page.url.origin}${page.url.pathname}`);
</script>

<svelte:head>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonical} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="TripSplit" />
  <meta property="og:title" content="TripSplit — plan the trip, split the bill" />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonical} />
  <meta property="og:image" content={`${page.url.origin}/og.png`} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="TripSplit — plan the trip, split the bill" />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={`${page.url.origin}/og.png`} />
</svelte:head>

<a class="skip-link" href="#main-content">Skip to content</a>
{@render children()}
<Toaster position="top-center" richColors />
