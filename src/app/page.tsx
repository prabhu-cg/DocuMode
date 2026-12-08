import { redirect } from "next/navigation";
import { getCurrentUser } from "@/modules/auth";

/** No marketing site yet: send visitors to the app or to sign in. */
export default async function Home({ searchParams }: PageProps<"/">) {
  // If Supabase falls back to the Site URL, the sign-in code lands here.
  const { code } = await searchParams;
  if (typeof code === "string") redirect(`/auth/callback?code=${encodeURIComponent(code)}`);
  redirect((await getCurrentUser()) ? "/workspaces" : "/sign-in");
}
