import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { plural } from "@/lib/format";
import { dbError } from "@/lib/db";
import { loadDesignData } from "@/modules/design-systems";
import { getPage, listPages } from "@/modules/editing";
import { hasAtLeast } from "@/modules/workspaces";
import { cn } from "@/lib/utils";
import { loadDesignSystem } from "../../../context";
import { createPageAction, deletePageAction, generateAction, renamePageAction } from "./actions";
import { BlockEditor } from "./block-editor";

export const metadata: Metadata = { title: "Documentation" };

export default async function DocumentationPage({
  params,
  searchParams,
}: PageProps<"/app/design-systems/[id]/documentation">) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase, role } = await loadDesignSystem(id, `/app/design-systems/${id}/documentation`);
  const canEdit = hasAtLeast(role, "editor");
  const [pages, data] = await Promise.all([listPages(supabase, id), loadDesignData(supabase, id)]);
  const hasData = data.sources.length > 0 && (data.components.length > 0 || data.tokens.length > 0);

  const nav = (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="outline" size="sm">
        <Link href={`/app/design-systems/${id}/documentation/preview`}>Preview site</Link>
      </Button>
      <Button asChild variant="outline" size="sm">
        <Link href={`/app/design-systems/${id}/documentation/publish`}>Publish and export</Link>
      </Button>
    </div>
  );

  if (pages.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <Card className="items-start">
          <h2 className="font-sans text-title">
            {hasData ? "Generate your documentation" : "Nothing to document yet"}
          </h2>
          {hasData ? (
            <>
              <p className="max-w-prose text-muted-foreground">
                DocuMode will create a suggested structure — Overview, Foundations, Components,
                Patterns, Guidelines and Resources — from{" "}
                {plural(data.components.length, "component")} and{" "}
                {plural(data.tokens.length, "token")}. Facts come from your file; anything your team
                has to write is a clearly marked suggestion. You can change all of it.
              </p>
              {canEdit ? (
                <ActionForm
                  action={generateAction.bind(null, id)}
                  className="flex flex-wrap items-center gap-3"
                >
                  <SubmitButton>Generate documentation</SubmitButton>
                </ActionForm>
              ) : (
                <p className="text-muted-foreground">Ask an editor or admin to generate it.</p>
              )}
            </>
          ) : (
            <>
              <p className="text-muted-foreground">
                Import your Figma file first. Documentation is generated from what it contains.
              </p>
              <Button asChild>
                <Link href={`/app/design-systems/${id}/import`}>Import from Figma</Link>
              </Button>
            </>
          )}
        </Card>
        {canEdit && (
          <Card>
            <h2 className="font-sans text-title">Or start from a blank page</h2>
            <ActionForm
              action={createPageAction.bind(null, id)}
              className="flex flex-wrap items-end gap-3"
            >
              <input type="hidden" name="parent" value="" />
              <div className="min-w-0 flex-1 basis-56 flex flex-col gap-2">
                <Label htmlFor="title">Section title</Label>
                <Input id="title" name="title" required maxLength={200} />
              </div>
              <SubmitButton variant="outline">Create section</SubmitButton>
            </ActionForm>
          </Card>
        )}
      </div>
    );
  }

  const requested = typeof query.page === "string" ? query.page : null;
  const selectedId = pages.find((p) => p.id === requested)?.id ?? pages[0]!.id;
  const selected = await getPage(supabase, id, selectedId);
  if (!selected) throw dbError({ message: "page vanished" });
  const sections = pages.filter((p) => !p.parentId);

  const imagesResult = await supabase
    .from("assets")
    .select("id, name")
    .eq("design_system_id", id)
    .is("source_id", null)
    .eq("scan_status", "clean")
    .order("created_at");
  const images = imagesResult.data ?? [];
  const suggestionCount = selected.blocks.filter(
    (b) => b.basis === "suggested" && !b.editedAt,
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {nav}
        {canEdit && hasData && (
          <ActionForm
            action={generateAction.bind(null, id)}
            className="flex flex-wrap items-center gap-3"
          >
            <SubmitButton variant="outline" size="sm">
              Regenerate from latest import
            </SubmitButton>
          </ActionForm>
        )}
      </div>
      <p className="max-w-prose text-muted-foreground">
        Regenerating refreshes blocks you have not edited and adds pages for new components. Blocks
        you have edited, pages you have saved, and anything you wrote yourself are never changed.
      </p>

      <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Pages" className="flex flex-col gap-4">
          {sections.map((section) => (
            <div key={section.id}>
              <Link
                href={`?page=${section.id}`}
                aria-current={section.id === selectedId ? "page" : undefined}
                className={cn(
                  "focus-ring block rounded-pill px-3 py-1.5 font-semibold break-words",
                  section.id === selectedId ? "bg-accent text-accent-foreground" : "hover:bg-muted",
                )}
              >
                {section.title}
              </Link>
              <ul className="ml-3 border-l pl-2">
                {pages
                  .filter((p) => p.parentId === section.id)
                  .map((page) => (
                    <li key={page.id}>
                      <Link
                        href={`?page=${page.id}`}
                        aria-current={page.id === selectedId ? "page" : undefined}
                        className={cn(
                          "focus-ring block rounded-pill px-3 py-1 break-words",
                          page.id === selectedId
                            ? "bg-accent font-semibold text-accent-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {page.title}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
          {canEdit && (
            <details className="rounded-menu border bg-card">
              <summary className="focus-ring cursor-pointer rounded-menu px-3 py-2 font-semibold">
                Add a page
              </summary>
              <ActionForm
                action={createPageAction.bind(null, id)}
                className="flex flex-col gap-3 border-t p-3"
              >
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="new-title">Title</Label>
                  <Input id="new-title" name="title" required maxLength={200} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="new-parent">Place it in</Label>
                  <Select
                    id="new-parent"
                    name="parent"
                    defaultValue={selected.page.parentId ?? selected.page.id}
                  >
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                    <option value="">A new section</option>
                  </Select>
                </div>
                <SubmitButton size="sm">Add page</SubmitButton>
              </ActionForm>
            </details>
          )}
        </nav>

        <section aria-label="Page editor" className="min-w-0">
          <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-lead break-words">{selected.page.title}</h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-label font-normal text-muted-foreground">
                <Badge variant="outline">/{selected.page.slug}</Badge>
                {selected.page.origin === "generated" ? "Generated page" : "Your page"}
                {suggestionCount > 0 && (
                  <Badge variant="warning">{plural(suggestionCount, "suggestion")} to write</Badge>
                )}
              </p>
            </div>
            {canEdit && (
              <div className="flex flex-wrap items-center gap-2">
                <details className="relative">
                  <summary className="focus-ring inline-flex h-control-sm cursor-pointer list-none items-center rounded-pill border border-border-strong px-4 font-semibold [&::-webkit-details-marker]:hidden">
                    Rename
                  </summary>
                  <ActionForm
                    action={renamePageAction.bind(null, id, selected.page.id)}
                    className="absolute right-0 z-10 mt-2 flex w-72 flex-wrap gap-2 rounded-menu border bg-popover p-3 shadow-raised"
                  >
                    <Label htmlFor="rename-title" className="sr-only">
                      Title
                    </Label>
                    <Input
                      id="rename-title"
                      name="title"
                      required
                      maxLength={200}
                      defaultValue={selected.page.title}
                    />
                    <SubmitButton size="sm">Save title</SubmitButton>
                  </ActionForm>
                </details>
                <ConfirmDialog
                  trigger="Delete page"
                  title={`Delete “${selected.page.title}”?`}
                  description={
                    selected.page.parentId
                      ? "The page and its blocks are deleted. This cannot be undone."
                      : "The section, all pages inside it and their blocks are deleted. This cannot be undone."
                  }
                  confirmLabel="Delete page"
                  action={deletePageAction.bind(null, id, selected.page.id)}
                />
              </div>
            )}
          </header>

          {canEdit ? (
            <BlockEditor
              // A new version or page means the stored blocks changed: start again from them.
              key={`${selected.page.id}:${selected.page.version}`}
              designSystemId={id}
              pageId={selected.page.id}
              version={selected.page.version}
              blocks={selected.blocks}
              components={data.components
                .filter((c) => !c.removed)
                .map((c) => ({ id: c.id, name: c.name }))}
              tokens={data.tokens.map((t) => ({
                id: t.id,
                label: [...t.groupPath, t.name].join(" / "),
              }))}
              images={images}
            />
          ) : (
            <p className="rounded-card border p-4 text-muted-foreground">
              Your role is read-only. Use{" "}
              <Link
                className="text-primary-text underline underline-offset-4"
                href={`/app/design-systems/${id}/documentation/preview`}
              >
                the preview
              </Link>{" "}
              to read the documentation.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
