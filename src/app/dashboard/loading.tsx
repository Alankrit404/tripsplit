import { Skeleton } from "@/components/ui";

export default function DashboardLoading() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line/70 bg-sand/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Skeleton className="h-6 w-28" />
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-10 w-28 rounded-xl" />
            <Skeleton className="size-9 rounded-full" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-3 h-10 w-80 max-w-full" />
        <Skeleton className="mt-3 h-4 w-64 max-w-full" />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-44 rounded-2xl" />
          ))}
        </div>
      </main>
    </div>
  );
}
