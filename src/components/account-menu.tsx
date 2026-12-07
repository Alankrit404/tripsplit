"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Settings, LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { Avatar } from "@/components/ui";

export function AccountMenu({
  name,
  avatarColor,
  email,
}: {
  name: string;
  avatarColor: string;
  email?: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      toast.success("Signed out");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not sign out");
      setLoading(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full p-0.5 transition hover:opacity-80"
        aria-label="Account menu"
      >
        <Avatar name={name} color={avatarColor} size="sm" />
      </button>
      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          />
          <div className="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-xl">
            <div className="border-b border-line px-3 py-2.5">
              <p className="truncate text-sm font-semibold">{name}</p>
              {email ? <p className="truncate text-xs text-ink-soft">{email}</p> : null}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                router.push("/dashboard");
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-sand"
            >
              <Settings className="size-4 text-ink-soft" /> All trips
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                router.push("/join");
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-sand"
            >
              <LifeBuoy className="size-4 text-ink-soft" /> Join a trip
            </button>
            <button
              type="button"
              onClick={signOut}
              disabled={loading}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-coral-soft disabled:opacity-60"
            >
              <LogOut className="size-4" /> {loading ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
