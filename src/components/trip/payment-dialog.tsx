"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, HandCoins, Info } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import type { StateTransfer, TripState } from "@/lib/types";
import { Button, Input, Label, Modal } from "@/components/ui";

export function PaymentDialog({
  open,
  onClose,
  state,
  preset,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  state: TripState;
  preset?: StateTransfer | null;
  onSaved: () => Promise<unknown> | unknown;
}) {
  const [fromMemberId, setFromMemberId] = useState(state.me.memberId);
  const [toMemberId, setToMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const lastOpen = useRef(false);

  useEffect(() => {
    if (open && !lastOpen.current) {
      lastOpen.current = true;
      if (preset) {
        setFromMemberId(preset.fromMemberId);
        setToMemberId(preset.toMemberId);
        setAmount((preset.amountMinor / 100).toString());
      } else {
        setFromMemberId(state.me.memberId);
        setToMemberId(state.members.find((member) => member.id !== state.me.memberId)?.id ?? "");
        setAmount("");
      }
      setSaving(false);
    }
    if (!open) lastOpen.current = false;
  }, [open, preset, state]);

  const fromName = useMemo(
    () => state.members.find((member) => member.id === fromMemberId)?.name ?? "Someone",
    [state.members, fromMemberId],
  );
  const toName = useMemo(
    () => state.members.find((member) => member.id === toMemberId)?.name ?? "someone",
    [state.members, toMemberId],
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await api(`/api/trips/${state.trip.id}/payments`, {
        method: "POST",
        body: JSON.stringify({ fromMemberId, toMemberId, amount }),
      });
      toast.success(`Payment recorded — ${fromName} → ${toName}`);
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not record the payment");
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record a payment"
      description="Money actually moved between two people. This adjusts both balances."
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="payment-form" loading={saving}>
            <HandCoins className="size-4" /> Record payment
          </Button>
        </div>
      }
    >
      <form id="payment-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div>
            <Label htmlFor="from-member">From</Label>
            <select
              id="from-member"
              value={fromMemberId}
              onChange={(event) => setFromMemberId(event.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/15"
            >
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>
          <ArrowRight className="mb-3 size-4 text-ink-soft" />
          <div>
            <Label htmlFor="to-member">To</Label>
            <select
              id="to-member"
              value={toMemberId}
              onChange={(event) => setToMemberId(event.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/15"
            >
              {state.members
                .filter((member) => member.id !== fromMemberId)
                .map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
        <div>
          <Label htmlFor="payment-amount">Amount ({state.trip.currency})</Label>
          <Input
            id="payment-amount"
            required
            inputMode="decimal"
            placeholder="1,200"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="text-lg font-semibold tabular-nums"
          />
        </div>
        <p className="flex items-start gap-1.5 rounded-lg bg-teal-soft/60 px-3 py-2 text-[11px] leading-relaxed text-teal-dark">
          <Info className="mt-0.5 size-3 shrink-0" />
          Recording {fromName} paying {toName} moves both balances towards zero. It is
          not an expense and does not change the trip total.
        </p>
      </form>
    </Modal>
  );
}
