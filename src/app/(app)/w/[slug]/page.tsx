import { redirect } from "next/navigation";
import { requirePageUser } from "@/modules/auth";

/** Old address. Workspaces are implicit now: switch to it, then show the dashboard. */
export default async function LegacyWorkspace({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  await requirePageUser(`/w/${encodeURIComponent(slug)}`);
  redirect(`/app/switch/${encodeURIComponent(slug)}`);
}
