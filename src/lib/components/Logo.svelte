<script lang="ts">
  import { cn } from "$lib/utils";

  let {
    class: className = "",
    compact = false,
  }: { class?: string; compact?: boolean } = $props();
</script>

<a href="/" class={cn("group inline-flex items-center gap-2.5", className)}>
  <span
    class="relative grid size-9 place-items-center rounded-xl bg-teal text-white shadow-sm shadow-teal/30 transition group-hover:bg-teal-dark"
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 19c6 0 4-14 14-14"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-dasharray="3 3.4"
      />
      <circle cx="5" cy="19" r="2.4" fill="currentColor" />
      <path
        d="M16 3h5v5"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </span>
  {#if !compact}
    <span class="text-[19px] font-semibold tracking-tight text-ink">
      Trip<span class="text-teal">Split</span>
    </span>
  {/if}
</a>
