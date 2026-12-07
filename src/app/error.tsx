"use client";

import { Button } from "@/components/ui/button";

/** Shows no error detail: messages may carry internals. The digest correlates with server logs. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex max-w-prose flex-col items-start gap-3 px-gutter py-20">
      <h1 className="text-headline">Something went wrong</h1>
      <p className="text-muted-foreground">
        Try again. {error.digest ? `If it keeps happening, quote reference ${error.digest}.` : ""}
      </p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
