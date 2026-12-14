import type { Metadata } from "next";
import { ReadonlyDocs } from "@/components/design-system/readonly-docs";
import { Badge } from "@/components/ui/badge";
import { examplePreviewUrl, exampleSnapshot } from "@/modules/example";
import { loadApp } from "../../context";

export const metadata: Metadata = { title: "Example documentation" };

export default async function ExampleDocumentationPage({
  searchParams,
}: PageProps<"/app/example/documentation">) {
  await loadApp("/app/example/documentation");
  const { page } = await searchParams;
  const snapshot = exampleSnapshot("full");
  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-prose">
        <p className="text-muted-foreground">
          Every page was generated from the components and tokens, then a person added a few lines
          of their own. Each block says what it rests on:
        </p>
        <dl className="mt-3 grid grid-cols-[max-content_minmax(0,1fr)] items-center gap-x-4 gap-y-2">
          <dt>
            <Badge variant="info">Extracted from file</Badge>
          </dt>
          <dd className="text-muted-foreground">States what the file says. Nothing invented.</dd>
          <dt>
            <Badge variant="warning">Suggested</Badge>
          </dt>
          <dd className="text-muted-foreground">
            A prompt for your team to answer. It stays off the published site until someone writes
            in it.
          </dd>
          <dt>
            <Badge variant="secondary">Written by you</Badge>
          </dt>
          <dd className="text-muted-foreground">Added by a person. An import never changes it.</dd>
        </dl>
      </div>
      <ReadonlyDocs
        snapshot={snapshot}
        currentSlug={typeof page === "string" ? page : null}
        hrefFor={(slug) => `/app/example/documentation?page=${slug}`}
        assetUrl={examplePreviewUrl}
      />
    </div>
  );
}
