import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getProfile } from "@/modules/auth";
import { loadApp } from "../context";
import { updateProfileAction } from "../actions";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { supabase, user, workspaces } = await loadApp("/app/profile");
  const profile = await getProfile(supabase, user.id);
  return (
    <div className="max-w-prose">
      <PageHeader
        title="Profile"
        description="Your account. You sign in with an emailed link, so there is no password to manage."
      />
      <Card className="mb-6">
        <h2 className="font-sans text-title">Details</h2>
        <p className="text-muted-foreground">
          Email: <span className="text-foreground">{user.email}</span>
        </p>
        <ActionForm
          action={updateProfileAction}
          className="flex flex-col items-start gap-3 *:w-full"
        >
          <Label htmlFor="displayName">Display name (optional)</Label>
          <Input
            id="displayName"
            name="displayName"
            maxLength={120}
            defaultValue={profile.displayName ?? ""}
          />
          <div>
            <SubmitButton variant="outline">Save</SubmitButton>
          </div>
        </ActionForm>
      </Card>
      <Card>
        <h2 className="font-sans text-title">Your workspaces</h2>
        <ul className="flex flex-col gap-2">
          {workspaces.map((workspace) => (
            <li key={workspace.id} className="flex flex-wrap items-center gap-2">
              <span className="text-foreground">{workspace.name}</span>
              <Badge variant="outline">{workspace.role}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
