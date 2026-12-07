import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { Logo } from "@/components/logo";
import { SignupForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Create account · TripSplit" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
        <Logo />
        <Link
          href="/login"
          className="text-sm font-semibold text-ink-soft transition hover:text-ink"
        >
          Sign in
        </Link>
      </header>
      <main className="mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-6 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:pt-12">
        <div className="max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-coral">
            Start here
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
            Plan the trip.
            <br />
            <span className="italic text-teal">We&apos;ll do the maths.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft sm:text-base">
            Create one shared trip, invite the group with a code, and log expenses
            as they happen. Everyone sees the same live balance — no spreadsheets,
            no &quot;I&apos;ll settle you later&quot;.
          </p>
          <ul className="mt-7 space-y-3">
            {[
              "Unlimited stops and travel legs",
              "Late joiners are only charged from the day they join",
              "Exact or equal splits, rounded to the paisa",
              "A final report you can screenshot for the group chat",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-ink">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-teal-soft text-teal">
                  <Check className="size-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-line bg-white p-5 shadow-xl shadow-ink/5 sm:p-7">
          <h2 className="text-lg font-semibold">Create your account</h2>
          <p className="mt-0.5 text-sm text-ink-soft">It takes about 20 seconds.</p>
          <div className="mt-6">
            <SignupForm />
          </div>
        </div>
      </main>
      <footer className="border-t border-line py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 text-xs text-ink-soft sm:px-6">
          <span>TripSplit · GDG IIT Patna</span>
          <Link href="/" className="inline-flex items-center gap-1 hover:text-ink">
            <ArrowLeft className="size-3.5" /> Back home
          </Link>
        </div>
      </footer>
    </div>
  );
}
