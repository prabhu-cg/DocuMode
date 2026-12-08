export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="max-w-prose animate-pulse">
      <div className="h-8 w-48 rounded-input bg-muted" />
      <div className="mt-8 h-16 rounded-card bg-muted" />
      <div className="mt-3 h-16 rounded-card bg-muted" />
    </div>
  );
}
