<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "$lib/utils";

  type Tone = "neutral" | "teal" | "coral" | "gold" | "green";

  let {
    tone = "neutral" as Tone,
    class: className = "",
    children,
  }: { tone?: Tone; class?: string; children?: Snippet } = $props();

  const tones: Record<Tone, string> = {
    neutral: "bg-surface-container text-on-surface-variant",
    teal: "bg-primary-container text-on-primary-container",
    coral: "m3-balance-owe-bg m3-balance-owe",
    gold: "bg-secondary-container text-on-secondary-container",
    green: "m3-balance-owed-bg m3-balance-owed",
  };
</script>

<span
  class={cn(
    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
    tones[tone],
    className,
  )}
>
  {@render children?.()}
</span>
