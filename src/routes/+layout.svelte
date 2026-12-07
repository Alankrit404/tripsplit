<script lang="ts">
  import "../app.css";
  import "leaflet/dist/leaflet.css";
  import { Toaster } from "svelte-sonner";

  let { children } = $props();
</script>

{@render children()}
<Toaster position="top-center" richColors />
