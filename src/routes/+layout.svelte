<script lang="ts">
  import "../app.css";
  import "leaflet/dist/leaflet.css";
  import { Toaster } from "svelte-sonner";

  let { children } = $props();
</script>

<a class="skip-link" href="#main-content">Skip to content</a>
{@render children()}
<Toaster position="top-center" richColors />
