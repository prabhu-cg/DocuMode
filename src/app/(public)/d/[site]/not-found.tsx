export default function SiteNotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-prose flex-col items-start justify-center gap-3 px-6">
      <h1 className="text-headline">This page is not available</h1>
      <p className="text-muted-foreground">
        The documentation may have been unpublished, or the address may be wrong.
      </p>
    </main>
  );
}
