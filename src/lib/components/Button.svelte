<script lang="ts">
  import { Loader2 } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { cn } from "$lib/utils";

  type Variant = "primary" | "secondary" | "ghost" | "danger" | "coral";
  type Size = "sm" | "md" | "lg";

  let {
    variant = "primary" as Variant,
    size = "md" as Size,
    loading = false,
    type = "button" as "button" | "submit" | "reset",
    disabled = false,
    class: className = "",
    onclick,
    form,
    title,
    children,
  }: {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    type?: "button" | "submit" | "reset";
    disabled?: boolean;
    class?: string;
    onclick?: (event: MouseEvent) => void;
    form?: string;
    title?: string;
    children?: Snippet;
  } = $props();

  const variants: Record<Variant, string> = {
    primary:
      "bg-teal text-white hover:bg-teal-dark shadow-sm shadow-teal/20 disabled:bg-teal/50",
    secondary:
      "bg-white text-ink border border-line hover:border-ink/20 hover:bg-sand/60 shadow-sm",
    ghost: "bg-transparent text-ink-soft hover:bg-ink/5 hover:text-ink",
    danger: "bg-coral-soft text-red-700 hover:bg-coral/20",
    coral: "bg-coral text-white hover:bg-[#e05a50] shadow-sm shadow-coral/25",
  };

  const sizes: Record<Size, string> = {
    sm: "h-9 px-3 text-sm gap-1.5 rounded-xl",
    md: "h-11 px-4 text-sm gap-2 rounded-xl",
    lg: "h-12 px-5 text-base gap-2 rounded-2xl",
  };
</script>

<button
  {type}
  {onclick}
  {form}
  {title}
  disabled={disabled || loading}
  class={cn(
    "inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/30 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
    variants[variant],
    sizes[size],
    className,
  )}
>
  {#if loading}
    <Loader2 class="size-4 animate-spin" />
  {/if}
  {@render children?.()}
</button>
