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
    neutral: "bg-sand-dark text-ink-soft",
    teal: "bg-teal-soft text-teal-dark",
    coral: "bg-coral-soft text-[#b3423a]",
    gold: "bg-amber-50 text-amber-800",
    green: "bg-emerald-50 text-emerald-700",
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
