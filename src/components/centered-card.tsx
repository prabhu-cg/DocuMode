import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { Card } from "@/components/ui/card";

/** Desk ground with one paper card, for signed-out and invitation screens. */
export function CenteredCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-surface px-gutter py-10">
      <Wordmark />
      <Card className="w-full max-w-sm p-6">
        <h1 className="text-headline break-words">{title}</h1>
        {children}
      </Card>
    </main>
  );
}
