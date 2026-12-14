import type { Metadata } from "next";
import Link from "next/link";
import { ComponentsView } from "@/components/design-system/components-view";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { plural } from "@/lib/format";
import { loadDesignData } from "@/modules/design-systems";
import { loadDesignSystem } from "../../../context";

export const metadata: Metadata = { title: "Components" };

export default async function ComponentsPage({
  params,
  searchParams,
}: PageProps<"/app/design-systems/[id]/components">) {
  const { id } = await params;
  const { imported } = await searchParams;
  const { supabase } = await loadDesignSystem(id, `/app/design-systems/${id}/components`);
  const data = await loadDesignData(supabase, id);
  const active = data.components.filter((c) => !c.removed);

  if (data.components.length === 0) {
    return (
      <Card className="items-start">
        <h2 className="font-sans text-title">No components yet</h2>
        <p className="text-muted-foreground">Import a Figma export to see its components here.</p>
        <Button asChild>
          <Link href={`/app/design-systems/${id}/import`}>Import from Figma</Link>
        </Button>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {imported && (
        <p role="status" className="rounded-card border bg-success-soft p-4 text-success">
          Import applied. Check the components below against your file, then{" "}
          <Link
            className="underline underline-offset-4"
            href={`/app/design-systems/${id}/documentation`}
          >
            generate documentation
          </Link>
          .
        </p>
      )}
      <p className="text-muted-foreground">
        {plural(active.length, "component")}. Everything here was read from your Figma file; where
        the file did not provide a value, it says so.
      </p>
      <ComponentsView
        data={data}
        previewUrl={(assetId) => `/app/design-systems/${id}/assets/${assetId}`}
      />
    </div>
  );
}
