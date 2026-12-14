import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { CenteredCard } from "@/components/centered-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createFirstWorkspaceAction } from "./actions";

const STEPS = [
  "Create a workspace for your team",
  "Create a design system",
  "Export your Figma file with the DocuMode plugin and import it",
  "Review what was extracted",
  "Generate, edit and publish your documentation",
];

/** Shown to someone with no workspace yet. */
export function Onboarding({ email }: { email: string }) {
  return (
    <CenteredCard title="Welcome to DocuMode">
      <p className="text-muted-foreground">
        You are signed in as {email}. Here is how you get from a Figma file to published
        documentation:
      </p>
      <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-foreground marker:text-primary-text">
        {STEPS.map((step, index) => (
          <li key={step} className={index === 0 ? "font-semibold" : ""}>
            {step}
          </li>
        ))}
      </ol>
      <ActionForm action={createFirstWorkspaceAction} className="flex flex-col gap-3">
        <Label htmlFor="name">Name your workspace</Label>
        <Input id="name" name="name" required maxLength={120} placeholder="Your company or team" />
        <SubmitButton>Create workspace</SubmitButton>
      </ActionForm>
      <p className="text-muted-foreground">
        Want to see the result first?{" "}
        <Link href="/app/example" className="text-primary-text underline underline-offset-4">
          Explore a finished example
        </Link>{" "}
        (read-only).
      </p>
    </CenteredCard>
  );
}
