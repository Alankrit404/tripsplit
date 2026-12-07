<script lang="ts">
  let {
    data,
    currency,
  }: {
    data: { label: string; value: number; color: string }[];
    currency: string;
  } = $props();

  const total = $derived(data.reduce((acc, row) => acc + row.value, 0));
  const max = $derived(Math.max(1, ...data.map((row) => row.value)));

  function money(value: number): string {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value / 100);
  }
</script>

<div class="space-y-2.5">
  {#each data as row (row.label)}
    <div>
      <div class="flex items-center justify-between text-[11px]">
        <span class="font-medium text-ink">{row.label}</span>
        <span class="tabular-nums text-ink-soft">
          {money(row.value)}
          {#if total > 0}
            <span class="ml-1 text-[10px] text-ink-soft/70">
              {Math.round((row.value / total) * 100)}%
            </span>
          {/if}
        </span>
      </div>
      <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-sand-dark">
        <div
          class="h-full rounded-full transition-all duration-500"
          style={`width:${(row.value / max) * 100}%;background-color:${row.color}`}
        ></div>
      </div>
    </div>
  {/each}
</div>
