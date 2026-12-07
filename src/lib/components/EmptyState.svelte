<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    emoji,
    title,
    body,
    action,
  }: {
    emoji: string;
    title: string;
    body: string;
    action?: Snippet;
  } = $props();
</script>

<div
  class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center"
>
  <div class="mb-3 text-4xl">{emoji}</div>
  <h3 class="text-base font-semibold text-ink">{title}</h3>
  <p class="mt-1 max-w-sm text-sm text-ink-soft">{body}</p>
  {#if action}
    <div class="mt-5">{@render action()}</div>
  {/if}
</div>
