import Link from "next/link";
import { ArrowLeft, MapPin, Sparkles, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { JoinForm } from "@/components/auth-forms";
import { DemoButton } from "@/components/demo-button";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_JOIN_CODE } from "@/lib/demo";

export const metadata = { title: "Join a trip · TripSplit" };

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const user = await getCurrentUser();
  const initialCode = (code ?? "").toUpperCase().slice(0, 10);

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
        <Logo />
        <Link
          href={user ? "/dashboard" : "/"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="size-4" /> {user ? "Dashboard" : "Home"}
        </Link>
      </header>

      <main className="mx-auto grid max-w-5xl gap-10 px-5 pb-20 pt-6 sm:px-6 lg:grid-cols-2 lg:items-center lg:pt-14">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1.5 text-xs font-semibold text-teal-dark">
            <Users className="size-3.5" /> Joining a group trip
          </span>
          <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
            Someone added you to the{" "}
            <span className="italic text-teal">trip.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
            Enter the code from the group chat. You&apos;ll see the route, who paid
            for what, and exactly whom to settle with at the end.
          </p>
          <div className="mt-6 space-y-2.5 text-sm text-ink">
            <p className="flex items-center gap-2.5">
              <MapPin className="size-4 text-coral" /> Your share starts from the
              moment you join
            </p>
            <p className="flex items-center gap-2.5">
              <Sparkles className="size-4 text-coral" /> No account needed — guests
              can join with just a name
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-white p-5 shadow-xl shadow-ink/5 sm:p-7">
          <h2 className="text-lg font-semibold">Join the trip</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            {initialCode ? "Confirm the code and hop in." : "Ask the admin for the 7-character trip code."}
          </p>
          <div className="mt-6">
            <JoinForm initialCode={initialCode} signedInName={user?.name} />
          </div>
          <div className="my-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
            <span className="h-px flex-1 bg-line" /> just looking?{" "}
            <span className="h-px flex-1 bg-line" />
          </div>
          <DemoButton
            variant="secondary"
            label="Open the demo trip instead"
            className="w-full"
          />
          <p className="mt-3 text-center text-xs text-ink-soft">
            Demo join code: <span className="font-mono font-semibold">{DEMO_JOIN_CODE}</span>
          </p>
        </div>
      </main>
    </div>
  );
}
