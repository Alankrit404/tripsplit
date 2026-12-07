<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "$lib/utils";

  let {
    class: className = "",
    children,
  }: { class?: string; children?: Snippet } = $props();
</script>

<div class={cn("rounded-2xl border border-line bg-white shadow-sm", className)}>
  {@render children?.()}
</div>
