import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="relative grid size-9 place-items-center rounded-xl bg-teal text-white shadow-sm shadow-teal/30 transition group-hover:bg-teal-dark">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5 19c6 0 4-14 14-14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="3 3.4"
          />
          <circle cx="5" cy="19" r="2.4" fill="currentColor" />
          <path d="M16 3h5v5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact ? (
        <span className="text-[19px] font-semibold tracking-tight text-ink">
          Trip<span className="text-teal">Split</span>
        </span>
      ) : null}
    </Link>
  );
}
