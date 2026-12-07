import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-prose flex-col items-start gap-3 px-gutter py-20">
      <h1 className="text-headline">Page not found</h1>
      <p className="text-muted-foreground">The page does not exist or you do not have access.</p>
      <Button asChild variant="outline">
        <Link href="/">Go home</Link>
      </Button>
    </main>
  );
}
