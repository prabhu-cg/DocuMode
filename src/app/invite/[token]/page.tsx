import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/(app)/actions";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { CenteredCard } from "@/components/centered-card";
import { Button } from "@/components/ui/button";
import { requirePageUser } from "@/modules/auth";
import { getInvitation } from "@/modules/workspaces";
import { acceptInvitationAction } from "./actions";

export const metadata: Metadata = { title: "Invitation", referrer: "no-referrer" };

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const { supabase, user } = await requirePageUser(`/invite/${encodeURIComponent(token)}`);
  const invitation = await getInvitation(supabase, token);

  if (invitation.status === "ready") {
    return (
      <CenteredCard title={`Join ${invitation.workspaceName}`}>
        <p className="text-muted-foreground">
          You are signed in as {user.email} and were invited as {invitation.role}.
        </p>
        <ActionForm
          action={acceptInvitationAction.bind(null, token)}
          className="flex flex-col gap-3"
        >
          <SubmitButton>Join workspace</SubmitButton>
        </ActionForm>
      </CenteredCard>
    );
  }

  return (
    <CenteredCard title="Invitation unavailable">
      <p className="text-muted-foreground">
        {invitation.status === "wrong_email"
          ? `This invitation is for a different email address. You are signed in as ${user.email}.`
          : "This link has expired, was revoked or has already been used. Ask for a new one."}
      </p>
      {invitation.status === "wrong_email" ? (
        <form action={signOut} className="flex flex-col">
          <Button type="submit" variant="outline">
            Sign out, then open the link again
          </Button>
        </form>
      ) : (
        <Button asChild variant="outline">
          <Link href="/workspaces">Go to your workspaces</Link>
        </Button>
      )}
    </CenteredCard>
  );
}
