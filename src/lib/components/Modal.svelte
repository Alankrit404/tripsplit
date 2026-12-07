<script lang="ts">
  import { X } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { cn } from "$lib/utils";

  let {
    open = false,
    onClose,
    title,
    description = "",
    size = "md" as "sm" | "md" | "lg",
    children,
    footer,
  }: {
    open?: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    size?: "sm" | "md" | "lg";
    children?: Snippet;
    footer?: Snippet;
  } = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  onclose={onClose}
  onclick={(event) => {
    if (event.target === dialog) onClose();
  }}
  class={cn(
    "m-auto max-h-[92vh] w-[calc(100vw-1.5rem)] overflow-hidden rounded-3xl border border-line bg-white p-0 shadow-2xl backdrop:bg-ink/45",
    widths[size],
  )}
>
  <div class="flex max-h-[92vh] flex-col">
    <div class="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
      <div>
        <h2 class="font-display text-2xl leading-tight text-ink">{title}</h2>
        {#if description}
          <p class="mt-0.5 text-sm text-ink-soft">{description}</p>
        {/if}
      </div>
      <button
        type="button"
        onclick={onClose}
        class="rounded-full p-2 text-ink-soft transition hover:bg-sand-dark hover:text-ink"
        aria-label="Close"
      >
        <X class="size-4" />
      </button>
    </div>
    <div class="overflow-y-auto px-5 py-4 sm:px-6">
      {@render children?.()}
    </div>
    {#if footer}
      <div class="border-t border-line bg-sand/50 px-5 py-4 sm:px-6">
        {@render footer()}
      </div>
    {/if}
  </div>
</dialog>
