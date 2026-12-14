import { notFound, redirect } from "next/navigation";
import { requirePageUser, requireWorkspace } from "@/modules/auth";
import { AppError } from "@/lib/errors";

/** Old address, keyed by slug. Design systems are addressed by id now. */
export default async function LegacyDesignSystem({
  params,
}: PageProps<"/w/[slug]/design-systems/[system]">) {
  const { slug, system } = await params;
  await requirePageUser(
    `/w/${encodeURIComponent(slug)}/design-systems/${encodeURIComponent(system)}`,
  );
  let id: string | undefined;
  try {
    const { supabase, workspace } = await requireWorkspace(slug, "viewer");
    const found = await supabase
      .from("design_systems")
      .select("id")
      .eq("workspace_id", workspace.id)
      .eq("slug", system)
      .maybeSingle();
    id = found.data?.id;
  } catch (error) {
    if (!(error instanceof AppError) || error.code !== "not_found") throw error;
  }
  if (!id) notFound();
  redirect(`/app/design-systems/${id}`);
}
