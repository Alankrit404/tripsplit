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
      "bg-primary text-on-primary hover:brightness-110 shadow-sm shadow-primary/20 disabled:bg-primary/50",
    secondary:
      "bg-surface-lowest text-on-surface border border-outline-variant hover:border-outline hover:bg-surface-container shadow-sm",
    ghost:
      "bg-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
    danger: "m3-balance-owe-bg m3-balance-owe hover:brightness-95",
    coral: "bg-tertiary text-on-tertiary hover:brightness-110 shadow-sm shadow-tertiary/25",
  };

  const sizes: Record<Size, string> = {
    sm: "h-9 px-4 text-sm gap-1.5 rounded-full",
    md: "h-11 px-5 text-sm gap-2 rounded-full",
    lg: "h-12 px-6 text-base gap-2 rounded-full",
  };
</script>

<button
  {type}
  {onclick}
  {form}
  {title}
  disabled={disabled || loading}
  class={cn(
    "inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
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
