export default function DashboardLoading() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col px-6 py-8">
      <div className="mb-8">
        <div className="h-7 w-64 animate-pulse rounded bg-neutral-800" />
        <div className="mt-2 h-4 w-80 animate-pulse rounded bg-neutral-900" />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-48 animate-pulse rounded-xl border border-neutral-800 bg-surface"
          />
        ))}
      </div>
    </div>
  );
}
