import { listWorkspaces } from "@/modules/workspaces";
import { loadWorkspace } from "./load";
import { WorkspaceNav } from "./nav";

export default async function WorkspaceLayout({ children, params }: LayoutProps<"/w/[slug]">) {
  const { slug } = await params;
  const { supabase, workspace } = await loadWorkspace(slug);
  const workspaces = await listWorkspaces(supabase);

  return (
    <div className="lg:flex">
      <WorkspaceNav current={workspace} workspaces={workspaces} />
      <main className="w-full max-w-app min-w-0 px-gutter py-10 lg:px-gutter-lg">{children}</main>
    </div>
  );
}
