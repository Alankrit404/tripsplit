<script lang="ts">
  import { AVATAR_STYLES } from "$lib/types";
  import { cn, initials as toInitials } from "$lib/utils";

  let {
    name,
    color = "teal",
    size = "md" as "xs" | "sm" | "md" | "lg",
    class: className = "",
  }: {
    name: string;
    color?: string;
    size?: "xs" | "sm" | "md" | "lg";
    class?: string;
  } = $props();

  const style = $derived(AVATAR_STYLES[color] ?? AVATAR_STYLES.teal);
  const sizes = {
    xs: "size-6 text-[9px]",
    sm: "size-8 text-[10px]",
    md: "size-10 text-xs",
    lg: "size-14 text-base",
  };
  const initials = $derived(toInitials(name));
</script>

<span
  class={cn(
    "inline-flex shrink-0 items-center justify-center rounded-full font-bold",
    style.bg,
    style.text,
    sizes[size],
    className,
  )}
  title={name}
>
  {initials || "?"}
</span>
