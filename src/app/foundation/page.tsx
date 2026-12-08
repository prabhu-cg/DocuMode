import { notFound } from "next/navigation";
import { Wordmark } from "@/components/brand/wordmark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Phase 0 placeholder: a reference sheet for the UI foundation. Not the marketing site. */
export default function FoundationPage() {
  // An internal reference sheet: not part of the public site.
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <>
      <header className="border-b bg-surface">
        <div className="mx-auto flex h-16 max-w-app items-center gap-3 px-gutter lg:px-gutter-lg">
          <Wordmark />
          <Badge variant="outline">Phase 0</Badge>
        </div>
      </header>
      <main className="mx-auto max-w-app px-gutter py-10 lg:px-gutter-lg">
        <h1 className="text-headline">Foundation reference</h1>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Shared components rendered from the design tokens, in both themes. Product features start
          in Phase 1.
        </p>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Specimen theme="light" />
          <Specimen theme="dark" />
        </div>
      </main>
    </>
  );
}

function Specimen({ theme }: { theme: "light" | "dark" }) {
  const inputId = `specimen-${theme}`;
  return (
    <section
      aria-label={`${theme} theme`}
      className={cn(theme, "rounded-card border bg-surface p-5 text-ink")}
    >
      <Card>
        <CardHeader>
          <CardTitle>{theme === "light" ? "Light theme" : "Dark theme"}</CardTitle>
          <CardDescription>Buttons, badges, fields and token names.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Delete</Button>
            <Button disabled variant="outline">
              Disabled
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>Soft</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="destructive">Error</Badge>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={inputId}>Workspace name</Label>
            <Input id={inputId} placeholder="Acme design" />
          </div>
          <code className="font-mono text-label font-medium text-primary-text">
            color.primary · radius.card
          </code>
        </CardContent>
      </Card>
    </section>
  );
}
