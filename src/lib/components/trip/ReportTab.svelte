<script lang="ts">
  import {
    ArrowRight,
    Download,
    FileText,
    MapPin,
    Printer,
    Receipt,
    Users,
    Wallet,
  } from "@lucide/svelte";
  import { dayLabel, formatDate, relativeDayLabel } from "$lib/format";
  import { formatMoney } from "$lib/money";
  import {
    CATEGORY_META,
    type ExpenseCategory,
    type TripState,
  } from "$lib/types";
  import Avatar from "$lib/components/Avatar.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Card from "$lib/components/Card.svelte";
  import Donut from "$lib/components/trip/Donut.svelte";
  import DayBars from "$lib/components/trip/DayBars.svelte";
  import HorizontalBars from "$lib/components/trip/HorizontalBars.svelte";
  import { memberMap, shortName } from "$lib/components/trip/utils";

  let {
    tripState,
    onOpenSettings,
  }: {
    tripState: TripState;
    onOpenSettings: () => void;
  } = $props();

  const members = $derived(memberMap(tripState));
  const average = $derived(
    tripState.members.length > 0 ? Math.round(tripState.totals.totalMinor / tripState.members.length) : 0,
  );
  const biggest = $derived([...tripState.expenses].sort((a, b) => b.amountMinor - a.amountMinor)[0]);
  const topCategory = $derived(
    [...tripState.totals.perCategory].sort((a, b) => b.amountMinor - a.amountMinor)[0],
  );
  const highestDay = $derived(
    [...tripState.totals.perDay].sort((a, b) => b.amountMinor - a.amountMinor)[0],
  );
  const categoryRows = $derived(
    (Object.keys(CATEGORY_META) as ExpenseCategory[]).map((key) => ({
      label: CATEGORY_META[key].label,
      value: tripState.totals.perCategory.find((row) => row.category === key)?.amountMinor ?? 0,
      color: CATEGORY_META[key].color,
    })),
  );

  function csvCell(value: string | number): string {
    const text = String(value);
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  }

  function downloadCsv() {
    const header = [
      "Date",
      "Title",
      "Category",
      "Amount",
      "Currency",
      "Paid by",
      "Split",
      "Shares",
      "Notes",
    ];
    const rows = tripState.expenses.map((expense) => [
      new Date(expense.spentAt).toISOString(),
      expense.title,
      expense.category,
      (expense.amountMinor / 100).toFixed(2),
      tripState.trip.currency,
      members.get(expense.paidByMemberId)?.name ?? "",
      expense.splitType,
      expense.shares
        .map(
          (share) =>
            `${members.get(share.memberId)?.name ?? share.memberId}:${(share.shareMinor / 100).toFixed(2)}`,
        )
        .join(" | "),
      expense.notes ?? "",
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tripState.trip.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-expenses.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
</script>

<div class="space-y-4">
  <div class="no-print flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="font-display text-3xl leading-tight">Trip report</h2>
      <p class="mt-0.5 text-sm text-ink-soft">
        {tripState.trip.status === "closed"
          ? "Final numbers for the group."
          : "An interim snapshot — close the trip when everyone is done."}
      </p>
    </div>
    <div class="flex items-center gap-2">
      <Button variant="secondary" onclick={downloadCsv} class="h-9 px-3 text-xs">
        <Download class="size-3.5" /> CSV
      </Button>
      <Button variant="secondary" onclick={() => window.print()} class="h-9 px-3 text-xs">
        <Printer class="size-3.5" /> Print / PDF
      </Button>
      {#if tripState.trip.status === "active" && tripState.me.role === "admin"}
        <Button onclick={onOpenSettings} class="h-9 px-3 text-xs">
          <FileText class="size-3.5" /> Finalise
        </Button>
      {/if}
    </div>
  </div>

  <div class="space-y-4 print:space-y-3">
    <Card class="print-card overflow-hidden">
      <div class="bg-ink px-5 py-5 text-white sm:px-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
              TripSplit report
            </p>
            <h3 class="mt-1 font-display text-3xl leading-tight">{tripState.trip.name}</h3>
            <p class="mt-1 flex items-center gap-1.5 text-xs text-white/60">
              <MapPin class="size-3.5" /> {tripState.stops.map((stop) => stop.name).join(" → ")}
            </p>
          </div>
          <Badge tone={tripState.trip.status === "closed" ? "coral" : "green"}>
            {tripState.trip.status === "closed" ? "Final" : "Interim"}
          </Badge>
        </div>
        <div class="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-white/60">
          <span>{formatDate(tripState.trip.startDate)} – {formatDate(tripState.trip.endDate)}</span>
          <span>{tripState.members.length} members</span>
          <span>{tripState.stops.length} stops</span>
          <span>{tripState.expenses.length} expenses</span>
          <span>Generated {formatDate(new Date())}</span>
        </div>
      </div>

      <div class="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
        <div class="rounded-xl bg-sand/80 p-3.5">
          <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
            Total spend
          </p>
          <p class="mt-1 text-2xl font-semibold tabular-nums">
            {formatMoney(tripState.totals.totalMinor, tripState.trip.currency)}
          </p>
        </div>
        <div class="rounded-xl bg-sand/80 p-3.5">
          <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
            Average / person
          </p>
          <p class="mt-1 text-2xl font-semibold tabular-nums">
            {formatMoney(average, tripState.trip.currency)}
          </p>
        </div>
        <div class="rounded-xl bg-sand/80 p-3.5">
          <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
            Biggest expense
          </p>
          <p class="mt-1 truncate text-sm font-semibold">{biggest ? biggest.title : "—"}</p>
          <p class="text-xs tabular-nums text-ink-soft">
            {biggest
              ? formatMoney(biggest.amountMinor, tripState.trip.currency)
              : "No expenses yet"}
          </p>
        </div>
      </div>
    </Card>

    <div class="grid gap-4 lg:grid-cols-2">
      <Card class="print-card p-4 sm:p-5">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">By category</h3>
          {#if topCategory && topCategory.amountMinor > 0}
            <span class="text-[10px] text-ink-soft">
              Top: {CATEGORY_META[topCategory.category].label}
            </span>
          {/if}
        </div>
        <div class="mt-4 flex flex-col items-center gap-5 sm:flex-row">
          <Donut
            size={150}
            thickness={20}
            data={categoryRows}
            centerValue={formatMoney(tripState.totals.totalMinor, tripState.trip.currency)}
            centerLabel="total"
          />
          <div class="w-full flex-1">
            <HorizontalBars
              currency={tripState.trip.currency}
              data={categoryRows.filter((row) => row.value > 0)}
            />
          </div>
        </div>
      </Card>

      <Card class="print-card p-4 sm:p-5">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">By day</h3>
          <span class="text-[10px] text-ink-soft">
            {tripState.totals.perDay.length} days ·{" "}
            {formatMoney(
              Math.round(tripState.totals.totalMinor / Math.max(1, tripState.totals.perDay.length)),
              tripState.trip.currency,
            )}{" "}
            / day
          </span>
        </div>
        <DayBars
          currency={tripState.trip.currency}
          data={tripState.totals.perDay.map((row) => ({
            ...row,
            label: dayLabel(`${row.date}T12:00:00+05:30`),
          }))}
          class="mt-4 h-36"
        />
        <div class="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs">
          <div>
            <p class="text-[10px] text-ink-soft">Highest day</p>
            <p class="font-semibold">
              {highestDay && highestDay.amountMinor > 0
                ? `${dayLabel(`${highestDay.date}T12:00:00+05:30`)} · ${formatMoney(highestDay.amountMinor, tripState.trip.currency)}`
                : "—"}
            </p>
          </div>
          <div>
            <p class="text-[10px] text-ink-soft">Highest category</p>
            <p class="font-semibold">
              {topCategory && topCategory.amountMinor > 0
                ? `${CATEGORY_META[topCategory.category].emoji} ${CATEGORY_META[topCategory.category].label}`
                : "—"}
            </p>
          </div>
        </div>
      </Card>
    </div>

    <Card class="print-card overflow-hidden">
      <div class="flex items-center justify-between border-b border-line px-4 py-3">
        <h3 class="flex items-center gap-2 text-sm font-semibold">
          <Users class="size-4 text-teal" /> Paid vs consumed
        </h3>
        <span class="text-[10px] uppercase tracking-wide text-ink-soft">
          net = paid − consumed + payments
        </span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[520px] text-left text-xs">
          <thead>
            <tr class="border-b border-line bg-sand/60 text-[10px] uppercase tracking-wide text-ink-soft">
              <th class="px-4 py-2 font-semibold">Member</th>
              <th class="px-3 py-2 text-right font-semibold">Paid</th>
              <th class="px-3 py-2 text-right font-semibold">Consumed</th>
              <th class="px-3 py-2 text-right font-semibold">Payments</th>
              <th class="px-4 py-2 text-right font-semibold">Net</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            {#each [...tripState.balances].sort((a, b) => b.netMinor - a.netMinor) as row (row.memberId)}
              {@const member = members.get(row.memberId)}
              {#if member}
                <tr>
                  <td class="px-4 py-2.5">
                    <div class="flex items-center gap-2">
                      <Avatar name={member.name} color={member.avatarColor} size="xs" />
                      <div>
                        <p class="font-medium">
                          {member.name}{member.id === tripState.me.memberId ? " (you)" : ""}
                        </p>
                        <p class="text-[9px] text-ink-soft">
                          joined {formatDate(member.joinedAt)}
                          {member.leftAt ? ` · left ${formatDate(member.leftAt)}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="px-3 py-2.5 text-right tabular-nums">
                    {formatMoney(row.paidMinor, tripState.trip.currency)}
                  </td>
                  <td class="px-3 py-2.5 text-right tabular-nums">
                    {formatMoney(row.consumedMinor, tripState.trip.currency)}
                  </td>
                  <td class="px-3 py-2.5 text-right tabular-nums text-ink-soft">
                    {row.settledMinor === 0
                      ? "—"
                      : `${row.settledMinor > 0 ? "+" : "−"}${formatMoney(Math.abs(row.settledMinor), tripState.trip.currency)}`}
                  </td>
                  <td
                    class={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                      row.netMinor > 0
                        ? "text-teal"
                        : row.netMinor < 0
                          ? "text-coral"
                          : "text-ink-soft"
                    }`}
                  >
                    {row.netMinor === 0
                      ? "settled"
                      : `${row.netMinor > 0 ? "+" : "−"}${formatMoney(Math.abs(row.netMinor), tripState.trip.currency)}`}
                  </td>
                </tr>
              {/if}
            {/each}
          </tbody>
        </table>
      </div>
    </Card>

    <div class="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <Card class="print-card p-4 sm:p-5">
        <div class="flex items-center justify-between">
          <h3 class="flex items-center gap-2 text-sm font-semibold">
            <Wallet class="size-4 text-coral" /> Settlement plan
          </h3>
          <span class="text-[10px] text-ink-soft">
            {tripState.settlement.length} payment{tripState.settlement.length === 1 ? "" : "s"}
          </span>
        </div>
        {#if tripState.settlement.length === 0}
          <p class="mt-3 rounded-xl bg-teal-soft/60 px-3 py-3 text-xs text-teal-dark">
            Everyone is square. Nothing left to pay.
          </p>
        {:else}
          <div class="mt-3 space-y-1.5">
            {#each tripState.settlement as transfer, index (index)}
              {@const from = members.get(transfer.fromMemberId)}
              {@const to = members.get(transfer.toMemberId)}
              <div class="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs">
                <span class="flex min-w-0 items-center gap-1.5">
                  <Avatar name={from?.name ?? "?"} color={from?.avatarColor ?? "teal"} size="xs" />
                  <span class="truncate font-medium">{shortName(from?.name ?? "Someone")}</span>
                  <ArrowRight class="size-3 shrink-0 text-ink-soft" />
                  <Avatar name={to?.name ?? "?"} color={to?.avatarColor ?? "teal"} size="xs" />
                  <span class="truncate font-medium">{shortName(to?.name ?? "someone")}</span>
                </span>
                <span class="ml-2 shrink-0 font-semibold tabular-nums">
                  {formatMoney(transfer.amountMinor, tripState.trip.currency)}
                </span>
              </div>
            {/each}
          </div>
        {/if}
        <p class="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-soft">
          <Receipt class="mt-0.5 size-3 shrink-0" />
          The minimum number of transactions is computed with an exact optimisation over final
          balances, not a greedy shortcut.
        </p>
      </Card>

      <Card class="print-card p-4 sm:p-5">
        <h3 class="text-sm font-semibold">Expense log</h3>
        <div class="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1 print:max-h-none">
          {#each [...tripState.expenses].sort((a, b) => +new Date(a.spentAt) - +new Date(b.spentAt)) as expense (expense.id)}
            <div class="flex items-center gap-2 text-[11px]">
              <span class="w-9 shrink-0 tabular-nums text-ink-soft">
                {relativeDayLabel(expense.spentAt, tripState.trip.startDate).replace("Day ", "D")}
              </span>
              <span class="min-w-0 flex-1 truncate">
                {CATEGORY_META[expense.category].emoji} {expense.title}
              </span>
              <span class="shrink-0 text-ink-soft">
                {shortName(members.get(expense.paidByMemberId)?.name ?? "")}
              </span>
              <span class="w-16 shrink-0 text-right font-semibold tabular-nums">
                {formatMoney(expense.amountMinor, tripState.trip.currency)}
              </span>
            </div>
          {/each}
          {#if tripState.expenses.length === 0}
            <p class="text-xs text-ink-soft">No expenses were logged.</p>
          {/if}
        </div>
        <div class="mt-3 flex items-center justify-between border-t border-line pt-3">
          <span class="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
            Total
          </span>
          <span class="text-sm font-semibold tabular-nums">
            {formatMoney(tripState.totals.totalMinor, tripState.trip.currency)}
          </span>
        </div>
      </Card>
    </div>

    <div class="flex flex-col items-center justify-between gap-2 rounded-2xl border border-line bg-white/60 px-4 py-3 text-[10px] text-ink-soft sm:flex-row print:border-0 print:bg-transparent">
      <span>
        {tripState.trip.name} · {formatDate(tripState.trip.startDate)} – {formatDate(tripState.trip.endDate)}
      </span>
      <span>
        Generated by TripSplit · all amounts in {tripState.trip.currency} · every rupee accounted
        for
      </span>
    </div>
  </div>
</div>
