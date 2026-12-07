"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  ArrowLeft,
  FileText,
  LayoutDashboard,
  Lock,
  MapPin,
  Plus,
  Receipt,
  Route as RouteIcon,
  Settings2,
  Share2,
  Sparkles,
  UserRound,
  Wallet,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { copyText } from "@/lib/client";
import { dayKey, formatDate, relativeDayLabel } from "@/lib/format";
import type { StateExpense, TripState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, Button } from "@/components/ui";
import { AccountMenu } from "@/components/account-menu";
import { OverviewTab } from "@/components/trip/overview-tab";
import { RouteTab } from "@/components/trip/route-tab";
import { ExpensesTab } from "@/components/trip/expenses-tab";
import { BalancesTab } from "@/components/trip/balances-tab";
import { ReportTab } from "@/components/trip/report-tab";
import { ExpenseDialog } from "@/components/trip/expense-dialog";
import { MembersDialog, PersonaSwitcher } from "@/components/trip/dialogs";
import { SettingsDialog } from "@/components/trip/settings-dialog";

type TabKey = "overview" | "route" | "expenses" | "balances" | "report";

const TABS: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "route", label: "Route", icon: RouteIcon },
  { key: "expenses", label: "Expenses", icon: Receipt },
  { key: "balances", label: "Balances", icon: Wallet },
  { key: "report", label: "Report", icon: FileText },
];

async function fetcher(url: string): Promise<TripState> {
  const response = await fetch(url, { cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error ?? "Could not refresh the trip");
  }
  return payload as TripState;
}

export function TripShell({ initialState }: { initialState: TripState }) {
  const { data, mutate, isValidating } = useSWR<TripState>(
    `/api/trips/${initialState.trip.id}`,
    fetcher,
    {
      fallbackData: initialState,
      refreshInterval: 4500,
      revalidateOnFocus: true,
      keepPreviousData: true,
    },
  );

  const state = data ?? initialState;
  const [tab, setTab] = useState<TabKey>("overview");
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<StateExpense | null>(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [personaOpen, setPersonaOpen] = useState(false);

  const meMember = state.members.find((member) => member.id === state.me.memberId);
  const canEdit = state.trip.status === "active" && state.me.isActive;

  const refresh = async () => {
    await mutate();
  };

  function openAdd() {
    setEditingExpense(null);
    setExpenseOpen(true);
  }

  function openEdit(expense: StateExpense) {
    setEditingExpense(expense);
    setExpenseOpen(true);
  }

  async function shareInvite() {
    const url = `${window.location.origin}/join?code=${state.trip.joinCode}`;
    try {
      await copyText(url);
      toast.success("Invite link copied — send it to the group");
    } catch {
      toast.error("Could not copy the link");
    }
  }

  return (
    <div className="min-h-screen bg-sand">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-sand/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-1.5 px-2.5 sm:h-16 sm:gap-3 sm:px-6">
          <Link
            href="/dashboard"
            className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-ink/5 hover:text-ink"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold tracking-tight text-ink sm:text-base">
                {state.trip.name}
              </h1>
              <span
                className={cn(
                  "hidden items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide sm:inline-flex",
                  state.trip.status === "closed"
                    ? "bg-coral-soft text-[#b3423a]"
                    : "bg-emerald-50 text-emerald-700",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    state.trip.status === "closed" ? "bg-coral" : "animate-pulse bg-emerald-500",
                  )}
                />
                {state.trip.status === "closed" ? "Closed" : "Live"}
              </span>
              {isValidating ? (
                <span className="hidden items-center gap-1 text-[9px] text-ink-soft lg:inline-flex">
                  <Wifi className="size-3 animate-pulse" /> syncing
                </span>
              ) : null}
            </div>
            <p className="flex items-center gap-1 truncate text-[10px] text-ink-soft sm:text-[11px]">
              <MapPin className="size-2.5 shrink-0" />
              {state.trip.origin} → {state.trip.destination}
              <span className="hidden sm:inline">
                {" "}· {formatDate(state.trip.startDate)} – {formatDate(state.trip.endDate)}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMembersOpen(true)}
            className="hidden -space-x-2 rounded-full px-1 py-1 transition hover:bg-ink/5 md:flex"
            aria-label="View members"
          >
            {state.members.slice(0, 4).map((member) => (
              <Avatar
                key={member.id}
                name={member.name}
                color={member.avatarColor}
                size="xs"
                className={cn("ring-2 ring-sand", member.leftAt && "opacity-50")}
              />
            ))}
            {state.members.length > 4 ? (
              <span className="grid size-6 place-items-center rounded-full bg-sand-dark text-[9px] font-bold text-ink-soft ring-2 ring-sand">
                +{state.members.length - 4}
              </span>
            ) : null}
          </button>

          <Button
            variant="secondary"
            size="sm"
            onClick={shareInvite}
            className="hidden h-9 sm:inline-flex"
          >
            <Share2 className="size-3.5" /> Invite
          </Button>
          <button
            type="button"
            onClick={shareInvite}
            className="grid size-8 place-items-center rounded-full text-ink-soft transition hover:bg-ink/5 hover:text-ink sm:hidden"
            aria-label="Copy invite link"
          >
            <Share2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="grid size-8 place-items-center rounded-full text-ink-soft transition hover:bg-ink/5 hover:text-ink"
            aria-label="Trip settings"
          >
            <Settings2 className="size-4" />
          </button>
          {meMember?.isDemo ? (
            <button
              type="button"
              onClick={() => setPersonaOpen(true)}
              className="grid size-8 place-items-center rounded-full text-coral transition hover:bg-coral-soft"
              aria-label="Switch demo account"
              title="Switch demo account"
            >
              <Sparkles className="size-4" />
            </button>
          ) : null}
          <AccountMenu name={state.me.name} avatarColor={meMember?.avatarColor ?? "teal"} />
        </div>
      </header>

      <nav className="sticky top-14 z-30 hidden border-b border-line/80 bg-sand/90 backdrop-blur sm:top-16 sm:block">
        <div className="mx-auto flex max-w-6xl gap-1 px-4 sm:px-6">
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium transition",
                  active ? "text-teal" : "text-ink-soft hover:text-ink",
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
                {active ? (
                  <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-teal" />
                ) : null}
                {item.key === "balances" && state.settlement.length > 0 ? (
                  <span className="ml-0.5 grid size-4 place-items-center rounded-full bg-coral text-[8px] font-bold text-white">
                    {state.settlement.length}
                  </span>
                ) : null}
              </button>
            );
          })}
          <div className="ml-auto flex items-center py-2">
            <button
              type="button"
              onClick={openAdd}
              disabled={!canEdit}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal px-3 text-[11px] font-semibold text-white transition hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="size-3.5" /> Add expense
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-6 sm:pb-12 sm:pt-6">
        {state.trip.status === "closed" ? (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-coral/20 bg-coral-soft px-3.5 py-2.5">
            <Lock className="size-4 shrink-0 text-[#b3423a]" />
            <p className="flex-1 text-[11px] leading-snug text-[#8f362f] sm:text-xs">
              This trip is closed and read-only. The report is marked final.
            </p>
            {state.me.role === "admin" ? (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="shrink-0 text-[11px] font-semibold text-[#8f362f] underline-offset-2 hover:underline"
              >
                Reopen
              </button>
            ) : null}
          </div>
        ) : null}

        {!state.me.isActive ? (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
            <UserRound className="size-4 shrink-0 text-amber-700" />
            <p className="text-[11px] leading-snug text-amber-800 sm:text-xs">
              You have left this trip. You can still see everything, but only an admin
              can add you back before you can add expenses.
            </p>
          </div>
        ) : null}

        {tab === "overview" ? (
          <OverviewTab
            state={state}
            onAddExpense={openAdd}
            onOpenMembers={() => setMembersOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onGoTo={setTab}
          />
        ) : null}
        {tab === "route" ? <RouteTab state={state} refresh={refresh} /> : null}
        {tab === "expenses" ? (
          <ExpensesTab
            state={state}
            onAdd={openAdd}
            onEdit={openEdit}
            refresh={refresh}
          />
        ) : null}
        {tab === "balances" ? <BalancesTab state={state} refresh={refresh} /> : null}
        {tab === "report" ? (
          <ReportTab state={state} onOpenSettings={() => setSettingsOpen(true)} />
        ) : null}

        <div className="mt-6 flex flex-col items-center justify-between gap-1 border-t border-line/70 pt-4 text-[10px] text-ink-soft sm:flex-row">
          <span>
            {state.me.name} · {state.me.role === "admin" ? "Admin" : "Member"} ·{" "}
            {dayKey(new Date()) < state.trip.startDate
              ? "Upcoming trip"
              : dayKey(new Date()) > state.trip.endDate
                ? "Trip complete"
                : relativeDayLabel(new Date().toISOString(), state.trip.startDate)}
          </span>
          <span className="flex items-center gap-1.5">
            Synced every few seconds · join code{" "}
            <span className="font-mono font-semibold tracking-wider">{state.trip.joinCode}</span>
          </span>
        </div>
      </main>

      {canEdit ? (
        <button
          type="button"
          onClick={openAdd}
          className="fixed bottom-20 right-4 z-30 grid place-items-center rounded-full bg-teal text-white shadow-xl shadow-teal/30 transition hover:bg-teal-dark active:scale-95 sm:hidden"
          style={{ width: 52, height: 52 }}
          aria-label="Add expense"
        >
          <Plus className="size-5" />
        </button>
      ) : null}


      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
        <div className="grid grid-cols-5">
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 py-2 text-[9px] font-medium transition",
                  active ? "text-teal" : "text-ink-soft",
                )}
              >
                <item.icon className={cn("size-[18px]", active && "stroke-[2.4]")} />
                {item.label}
                {active ? (
                  <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-teal" />
                ) : null}
                {item.key === "balances" && state.settlement.length > 0 ? (
                  <span className="absolute right-3 top-1.5 grid size-3.5 place-items-center rounded-full bg-coral text-[7px] font-bold text-white">
                    {state.settlement.length}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      <ExpenseDialog
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        state={state}
        expense={editingExpense}
        onSaved={refresh}
      />
      <MembersDialog
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        state={state}
        refresh={refresh}
      />
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        refresh={refresh}
        onOpenMembers={() => {
          setSettingsOpen(false);
          setMembersOpen(true);
        }}
      />
      <PersonaSwitcher
        open={personaOpen}
        onClose={() => setPersonaOpen(false)}
        state={state}
      />
    </div>
  );
}
