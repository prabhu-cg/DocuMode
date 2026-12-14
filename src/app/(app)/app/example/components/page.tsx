import type { Metadata } from "next";
import { ComponentsView } from "@/components/design-system/components-view";
import { plural } from "@/lib/format";
import { exampleDesignData, examplePreviewUrl } from "@/modules/example";
import { loadApp } from "../../context";

export const metadata: Metadata = { title: "Example components" };

export default async function ExampleComponentsPage() {
  await loadApp("/app/example/components");
  const data = exampleDesignData();
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-prose text-muted-foreground">
        {plural(data.components.length, "component")}, read from a Figma export. Open one to see its
        properties, variants and the tokens it uses. Where the file had no value, such as
        Button&rsquo;s description, it says so instead of making one up.
      </p>
      <ComponentsView data={data} previewUrl={examplePreviewUrl} />
    </div>
  );
}
