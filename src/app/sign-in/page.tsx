import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { CenteredCard } from "@/components/centered-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCurrentUser, safeRedirectPath } from "@/modules/auth";
import { requestSignInLink } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const params = await searchParams;
  const next = safeRedirectPath(typeof params.next === "string" ? params.next : null);
  if (await getCurrentUser()) redirect(next);

  return (
    <CenteredCard title="Sign in">
      <p className="text-muted-foreground">
        We will email you a link. No password needed. DocuMode is in early development, so sign-in
        works only for the project team.{" "}
        <Link href="/#waitlist" className="text-primary-text underline underline-offset-4">
          Join the waitlist
        </Link>
        .
      </p>
      {params.error === "link" && (
        <p role="alert" className="text-destructive">
          That link has expired, was already used, or was opened in a different browser. Request a
          new one.
        </p>
      )}
      <ActionForm action={requestSignInLink.bind(null, next)} className="flex flex-col gap-3">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
        <SubmitButton>Email me a link</SubmitButton>
      </ActionForm>
    </CenteredCard>
  );
}
