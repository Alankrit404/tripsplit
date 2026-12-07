import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { NewTripBack, NewTripForm } from "@/components/new-trip-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Plan a trip · TripSplit" };

export default async function NewTripPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/trips/new");

  return (
    <div className="min-h-screen">
      <header className="border-b border-line/70 bg-sand/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <NewTripBack />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
            New trip
          </p>
          <h1 className="mt-1.5 font-display text-4xl leading-tight sm:text-5xl">
            Give the trip a{" "}
            <span className="italic text-teal">shape.</span>
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            Start with the two ends. You can insert every stop in between once the
            trip is live and the group has joined.
          </p>
        </div>
        <div className="mt-7">
          <NewTripForm />
        </div>
      </main>
    </div>
  );
}
