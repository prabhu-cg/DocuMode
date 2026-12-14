import { redirect } from "next/navigation";
import { requirePageUser } from "@/modules/auth";

export default async function LegacyMembers({ params }: PageProps<"/w/[slug]/members">) {
  const { slug } = await params;
  await requirePageUser(`/w/${encodeURIComponent(slug)}/members`);
  redirect(`/app/switch/${encodeURIComponent(slug)}?to=/app/members`);
}
