<script lang="ts">
  import { cn } from "$lib/utils";

  let {
    data,
    currency = "INR",
    class: className = "",
  }: {
    data: { date: string; amountMinor: number; label?: string }[];
    currency?: string;
    class?: string;
  } = $props();

  const max = $derived(Math.max(1, ...data.map((row) => row.amountMinor)));

  function barTitle(row: { label?: string; date: string; amountMinor: number }): string {
    const formatted = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(row.amountMinor / 100);
    return `${row.label ?? row.date}: ${formatted}`;
  }
</script>

<div class={cn("flex h-32 items-end gap-1.5", className)}>
  {#each data as row (row.date)}
    {@const height = Math.max(4, Math.round((row.amountMinor / max) * 100))}
    <div class="group flex h-full flex-1 flex-col items-center justify-end gap-1">
      <div class="relative flex w-full flex-1 items-end">
        <div
          class="w-full rounded-t-md bg-teal/75 transition group-hover:bg-teal"
          style={`height:${height}%`}
          title={barTitle(row)}
        ></div>
      </div>
      <span class="w-full truncate text-center text-[9px] text-ink-soft">
        {row.label ?? row.date.slice(8)}
      </span>
    </div>
  {/each}
</div>
