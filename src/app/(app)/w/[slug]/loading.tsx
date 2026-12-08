export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="max-w-5xl animate-pulse">
      <div className="h-8 w-48 rounded-input bg-muted" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="h-36 rounded-card bg-muted" />
        <div className="h-36 rounded-card bg-muted" />
        <div className="h-36 rounded-card bg-muted" />
      </div>
    </div>
  );
}
