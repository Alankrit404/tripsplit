<script lang="ts">
  let {
    data,
    size = 160,
    thickness = 22,
    centerLabel,
    centerValue,
  }: {
    data: { label: string; value: number; color: string }[];
    size?: number;
    thickness?: number;
    centerLabel?: string;
    centerValue?: string;
  } = $props();

  const total = $derived(data.reduce((acc, row) => acc + row.value, 0));
  const radius = $derived((size - thickness) / 2);
  const circumference = $derived(2 * Math.PI * radius);

  const segments = $derived.by(() => {
    let offset = 0;
    return data
      .filter((row) => row.value > 0)
      .map((row) => {
        const length = total > 0 ? (row.value / total) * circumference : 0;
        const segment = {
          ...row,
          dash: `${length} ${circumference - length}`,
          offset: -offset,
        };
        offset += length;
        return segment;
      });
  });
</script>

<div class="relative inline-grid place-items-center" style={`width:${size}px;height:${size}px`}>
  <svg
    width={size}
    height={size}
    class="-rotate-90"
    role="img"
    aria-label="Category breakdown"
  >
    <circle
      cx={size / 2}
      cy={size / 2}
      r={radius}
      fill="none"
      stroke="#f1ebe1"
      stroke-width={thickness}
    />
    {#each segments as segment (segment.label)}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={segment.color}
        stroke-width={thickness}
        stroke-dasharray={segment.dash}
        stroke-dashoffset={segment.offset}
        stroke-linecap="butt"
      />
    {/each}
  </svg>
  <div class="absolute text-center">
    {#if centerValue}
      <p class="text-lg font-semibold tracking-tight text-ink">{centerValue}</p>
    {/if}
    {#if centerLabel}
      <p class="text-[10px] text-ink-soft">{centerLabel}</p>
    {/if}
  </div>
</div>
