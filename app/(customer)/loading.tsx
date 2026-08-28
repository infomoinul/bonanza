export default function Loading() {
  return (
    <div className="space-y-4 py-8" aria-busy="true" aria-live="polite">
      <div className="h-28 animate-pulse rounded-xl bg-ink-200" />
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-10 w-28 animate-pulse rounded-full bg-ink-200" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-72 animate-pulse rounded-xl bg-ink-200" />
        ))}
      </div>
      <span className="sr-only">Loading the menu…</span>
    </div>
  );
}
