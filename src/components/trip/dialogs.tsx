"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Copy,
  Crown,
  LogOut,
  ShieldCheck,
  UserCheck,
  UserMinus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api, copyText } from "@/lib/client";
import { formatDate, formatDateTime } from "@/lib/format";
import type { TripState } from "@/lib/types";
import { Avatar, Badge, Button, Modal } from "@/components/ui";

export function MembersDialog({
  open,
  onClose,
  state,
  refresh,
}: {
  open: boolean;
  onClose: () => void;
  state: TripState;
  refresh: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const isAdmin = state.me.role === "admin";
  const admins = useMemo(
    () => state.members.filter((member) => member.role === "admin"),
    [state.members],
  );

  async function act(memberId: string, action: string, label: string) {
    setBusy(memberId + action);
    try {
      await api(`/api/trips/${state.trip.id}/members/${memberId}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      toast.success(label);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the member");
    } finally {
      setBusy(null);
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
      title="The group"
      description="Everyone who has been part of this trip, and when."
      footer={
        <div className="flex items-center justify-between gap-3">
          <Button variant="secondary" size="sm" onClick={copyInvite}>
            <Copy className="size-3.5" /> Invite link
          </Button>
          <p className="text-[11px] text-ink-soft">
            Code <span className="font-mono font-bold tracking-wider">{state.trip.joinCode}</span>
          </p>
        </div>
      }
    >
      <div className="divide-y divide-line">
        {state.members.map((member) => {
          const isMe = member.id === state.me.memberId;
          const isOnlyAdmin = member.role === "admin" && admins.length <= 1;
          return (
            <div key={member.id} className="flex flex-wrap items-center gap-3 py-3">
              <Avatar name={member.name} color={member.avatarColor} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-semibold">{member.name}</p>
                  {isMe ? <Badge tone="teal">You</Badge> : null}
                  {member.role === "admin" ? (
                    <Badge tone="gold">
                      <Crown className="size-2.5" /> Admin
                    </Badge>
                  ) : null}
                  {member.leftAt ? <Badge tone="coral">Left</Badge> : null}
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] text-ink-soft">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="size-2.5" /> joined {formatDate(member.joinedAt)}
                  </span>
                  {member.leftAt ? (
                    <span>· left {formatDate(member.leftAt)}</span>
                  ) : (
                    <span>· still on the trip</span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {isMe && !member.leftAt ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-[11px]"
                    loading={busy === `${member.id}leave`}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Leave this trip? Your past expenses stay in the ledger, but you won't be charged for new ones.",
                        )
                      ) {
                        act(member.id, "leave", "You left the trip");
                      }
                    }}
                  >
                    <LogOut className="size-3" /> Leave
                  </Button>
                ) : null}

                {isAdmin && !isMe ? (
                  <>
                    {member.leftAt ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 text-[11px]"
                        loading={busy === `${member.id}mark-active`}
                        onClick={() => act(member.id, "mark-active", `${member.name} is back on the trip`)}
                      >
                        <UserCheck className="size-3" /> Re-add
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 text-[11px]"
                        loading={busy === `${member.id}mark-left`}
                        onClick={() => {
                          if (window.confirm(`Mark ${member.name} as having left the trip?`)) {
                            act(member.id, "mark-left", `${member.name} marked as left`);
                          }
                        }}
                      >
                        <UserMinus className="size-3" /> Mark left
                      </Button>
                    )}
                    {member.role === "admin" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-[11px]"
                        loading={busy === `${member.id}demote`}
                        onClick={() => act(member.id, "demote", `${member.name} is now a member`)}
                      >
                        <ShieldCheck className="size-3" /> Demote
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-[11px]"
                        loading={busy === `${member.id}promote`}
                        onClick={() => act(member.id, "promote", `${member.name} is now an admin`)}
                      >
                        <Crown className="size-3" /> Make admin
                      </Button>
                    )}
                  </>
                ) : null}

                {isMe && isAdmin && isOnlyAdmin ? (
                  <span className="text-[9px] text-ink-soft">Make someone else admin first</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl bg-sand/80 px-3.5 py-3">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
          <Users className="size-3.5 text-teal" /> How late joiners are handled
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
          Each member has a join time and an optional leave time. Expenses are only split
          with people whose window covers the expense date. An admin can override a specific
          expense when the group agrees.
        </p>
      </div>
    </Modal>
  );
}


export function PersonaSwitcher({
  open,
  onClose,
  state,
}: {
  open: boolean;
  onClose: () => void;
  state: TripState;
}) {
  const [busy, setBusy] = useState<string | null>(null);

  async function switchTo(memberId: string) {
    setBusy(memberId);
    try {
      await api("/api/auth/demo", {
        method: "POST",
        body: JSON.stringify({ memberId }),
      });
      toast.success("Switched demo account");
      window.location.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not switch account");
      setBusy(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Try another perspective"
      description="This is a demo trip. Switch to any member to see exactly what they see."
      size="md"
    >
      <div className="space-y-2">
        {state.members.map((member) => {
          const isMe = member.id === state.me.memberId;
          return (
            <button
              key={member.id}
              type="button"
              disabled={Boolean(member.leftAt) || isMe || busy !== null}
              onClick={() => switchTo(member.id)}
              className="flex w-full items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left transition enabled:hover:border-teal/40 enabled:hover:bg-teal-soft/30 disabled:opacity-60"
            >
              <Avatar name={member.name} color={member.avatarColor} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  {member.name}
                  {member.role === "admin" ? <Crown className="size-3 text-amber-500" /> : null}
                </span>
                <span className="text-[10px] text-ink-soft">
                  {member.leftAt
                    ? `Left ${formatDateTime(member.leftAt)}`
                    : `Joined ${formatDate(member.joinedAt)}`}
                </span>
              </span>
              {isMe ? (
                <Badge tone="teal">Viewing</Badge>
              ) : member.leftAt ? (
                <Badge>Left</Badge>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal">
                  Switch <ArrowRight className="size-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
        Demo accounts use the password <span className="font-mono">demo1234</span>. Switching
        preserves everyone&apos;s data — only your point of view changes.
      </p>
    </Modal>
  );
}
