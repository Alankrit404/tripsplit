"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Copy,
  DoorOpen,
  Lock,
  Save,
  Unlock,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api, copyText } from "@/lib/client";
import { formatDate } from "@/lib/format";
import type { TripState } from "@/lib/types";
import { Badge, Button, Input, Label, Modal } from "@/components/ui";

export function SettingsDialog({
  open,
  onClose,
  state,
  refresh,
  onOpenMembers,
}: {
  open: boolean;
  onClose: () => void;
  state: TripState;
  refresh: () => Promise<unknown>;
  onOpenMembers: () => void;
}) {
  const isAdmin = state.me.role === "admin";
  const [name, setName] = useState(state.trip.name);
  const [startDate, setStartDate] = useState(state.trip.startDate);
  const [endDate, setEndDate] = useState(state.trip.endDate);
  const [saving, setSaving] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const lastOpen = useRef(false);

  useEffect(() => {
    if (open && !lastOpen.current) {
      lastOpen.current = true;
      setName(state.trip.name);
      setStartDate(state.trip.startDate);
      setEndDate(state.trip.endDate);
      setSaving(false);
      setStatusBusy(false);
    }
    if (!open) lastOpen.current = false;
  }, [open, state.trip]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (endDate < startDate) {
      toast.error("The end date must be on or after the start date");
      return;
    }
    setSaving(true);
    try {
      await api(`/api/trips/${state.trip.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name, startDate, endDate }),
      });
      toast.success("Trip updated");
      await refresh();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the trip");
      setSaving(false);
    }
  }

  async function toggleClosed() {
    const closing = state.trip.status === "active";
    if (
      closing &&
      !window.confirm(
        "Close the trip? New expenses and payments will be blocked until it is reopened. This is what the final report is for.",
      )
    ) {
      return;
    }
    setStatusBusy(true);
    try {
      await api(`/api/trips/${state.trip.id}/close`, {
        method: "POST",
        body: JSON.stringify({ closed: closing }),
      });
      toast.success(closing ? "Trip closed — final report ready" : "Trip reopened");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change the trip status");
    } finally {
      setStatusBusy(false);
    }
  }

  async function copyInvite() {
    try {
      await copyText(`${window.location.origin}/join?code=${state.trip.joinCode}`);
      toast.success("Invite link copied");
    } catch {
      toast.error("Could not copy");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Trip settings"
      description={isAdmin ? "You are the admin for this trip." : "Only the admin can edit these."}
      size="md"
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between rounded-xl bg-sand/80 px-3.5 py-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold">
              <Users className="size-3.5 text-teal" /> Join code
          </p>
            <p className="font-mono text-base font-bold tracking-[0.18em]">{state.trip.joinCode}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={state.trip.status === "closed" ? "coral" : "green"}>
              {state.trip.status === "closed" ? "Closed" : "Active"}
            </Badge>
            <Button size="sm" variant="secondary" onClick={copyInvite} className="h-8">
              <Copy className="size-3" /> Copy link
            </Button>
          </div>
        </div>

        <form onSubmit={save} className="space-y-4">
          <div>
            <Label htmlFor="settings-name">Trip name</Label>
            <Input
              id="settings-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={!isAdmin}
              required
              maxLength={80}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="settings-start">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3" /> Start
                </span>
              </Label>
              <Input
                id="settings-start"
                type="date"
                value={startDate}
                disabled={!isAdmin}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  if (event.target.value > endDate) setEndDate(event.target.value);
                }}
                required
              />
            </div>
            <div>
              <Label htmlFor="settings-end">End</Label>
              <Input
                id="settings-end"
                type="date"
                min={startDate}
                value={endDate}
                disabled={!isAdmin}
                onChange={(event) => setEndDate(event.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <p className="text-[11px] text-ink-soft">
              The trip currently runs {formatDate(state.trip.startDate)} to{" "}
              {formatDate(state.trip.endDate)}. Changing dates does not move existing
              expenses.
            </p>
          </div>
          {isAdmin ? (
            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                <Save className="size-4" /> Save changes
              </Button>
            </div>
          ) : null}
        </form>

        <div className="border-t border-line pt-4">
          <h4 className="text-sm font-semibold">Group & access</h4>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={onOpenMembers}>
              <Users className="size-3.5" /> Manage members
            </Button>
            {isAdmin ? (
              <Button
                variant={state.trip.status === "closed" ? "primary" : "secondary"}
                size="sm"
                onClick={toggleClosed}
                loading={statusBusy}
              >
                {state.trip.status === "closed" ? (
                  <>
                    <Unlock className="size-3.5" /> Reopen trip
                  </>
                ) : (
                  <>
                    <Lock className="size-3.5" /> Close trip & finalise
                  </>
                )}
              </Button>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
            {state.trip.status === "closed"
              ? "Closed trips are read-only. Reopen to fix a missed expense or record a payment."
              : "Closing locks the ledger and marks the report as final. It does not delete anything."}
          </p>
        </div>

        {state.me.isActive ? (
          <div className="rounded-xl border border-line p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <DoorOpen className="size-3.5 text-coral" /> Leaving the trip
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
              You can leave from the members list. Your history stays in the ledger, but
              future expenses won&apos;t include you. Only an admin can add you back.
            </p>
          </div>
        ) : (
          <p className="rounded-xl bg-coral-soft px-3.5 py-3 text-[11px] text-[#b3423a]">
            You have left this trip. Ask an admin to re-add you if you need to make changes.
          </p>
        )}
      </div>
    </Modal>
  );
}
