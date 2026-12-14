import { Badge } from "@/components/ui/badge";
import type { DesignData } from "@/modules/design-systems";
import { plural } from "@/lib/format";

const size = (s: { width: number; height: number } | null) =>
  s
    ? `${Math.round(s.width * 100) / 100} × ${Math.round(s.height * 100) / 100} px`
    : "Not provided";

/**
 * Every component read from a file, with what it holds and what it does not. Used for a real design
 * system and for the read-only example, so they cannot drift apart. `previewUrl` says where a
 * preview image is served from.
 */
export function ComponentsView({
  data,
  previewUrl,
}: {
  data: DesignData;
  previewUrl: (assetId: string) => string;
}) {
  const tokens = new Map(data.tokens.map((t) => [t.id, t]));
  const sources = new Map(data.sources.map((s) => [s.id, s.name]));
  const byId = new Map(data.components.map((c) => [c.id, c]));
  const active = data.components.filter((c) => !c.removed);
  const removed = data.components.filter((c) => c.removed);
  return (
    <ul className="flex flex-col gap-3">
      {[...active, ...removed].map((component) => (
        <li key={component.id}>
          <details className="rounded-card border bg-card">
            <summary className="focus-ring flex cursor-pointer flex-wrap items-center gap-3 rounded-card p-4">
              <span className="min-w-0 flex-1 basis-48 font-semibold break-words text-foreground">
                {component.name}
              </span>
              <Badge variant="secondary">
                {component.kind === "component-set" ? "Component set" : "Component"}
              </Badge>
              {component.removed && <Badge variant="warning">Removed from file</Badge>}
              <span className="text-label font-normal text-muted-foreground">
                {plural(component.variants.length, "variant")} ·{" "}
                {plural(component.properties.length, "property", "properties")}
              </span>
            </summary>
            <div className="grid gap-6 border-t p-4 lg:grid-cols-[minmax(0,1fr)_14rem]">
              <div className="flex min-w-0 flex-col gap-4">
                <p className={component.description ? "" : "text-muted-foreground"}>
                  {component.description ?? "The Figma component has no description."}
                </p>
                <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
                  <dt className="text-muted-foreground">Size</dt>
                  <dd>{size(component.size)}</dd>
                  <dt className="text-muted-foreground">Source</dt>
                  <dd className="break-words">
                    {sources.get(component.sourceId) ?? "Unknown"}
                    {component.pagePath.length > 0 ? ` › ${component.pagePath.join(" › ")}` : ""}
                  </dd>
                  <dt className="text-muted-foreground">Figma id</dt>
                  <dd className="font-mono">{component.externalId}</dd>
                </dl>
                {component.properties.length > 0 && (
                  <table className="w-full text-left">
                    <caption className="mb-1 text-left font-semibold">Properties</caption>
                    <thead>
                      <tr className="text-label font-normal text-muted-foreground">
                        <th className="py-1 pr-3 font-semibold">Name</th>
                        <th className="py-1 pr-3 font-semibold">Type</th>
                        <th className="py-1 pr-3 font-semibold">Default</th>
                        <th className="py-1 font-semibold">Options</th>
                      </tr>
                    </thead>
                    <tbody>
                      {component.properties.map((p) => (
                        <tr key={p.externalId} className="border-t align-top">
                          <td className="py-1.5 pr-3">{p.name}</td>
                          <td className="py-1.5 pr-3">{p.type}</td>
                          <td className="py-1.5 pr-3 font-mono">
                            {p.defaultValue === null || p.defaultValue === undefined
                              ? "—"
                              : String(p.defaultValue)}
                          </td>
                          <td className="py-1.5">{p.options?.join(", ") ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {component.tokenIds.length > 0 && (
                  <div>
                    <p className="mb-1 font-semibold">Tokens used</p>
                    <ul className="flex flex-wrap gap-2">
                      {component.tokenIds.map((tokenId) => {
                        const token = tokens.get(tokenId);
                        return token ? (
                          <li key={tokenId}>
                            <Badge variant="outline">
                              {[...token.groupPath, token.name].join(" / ")}
                            </Badge>
                          </li>
                        ) : null;
                      })}
                    </ul>
                  </div>
                )}
                {component.instanceOf.length > 0 && (
                  <p>
                    <span className="font-semibold">Contains:</span>{" "}
                    {component.instanceOf
                      .flatMap((cid) => (byId.get(cid) ? [byId.get(cid)!.name] : []))
                      .join(", ")}
                  </p>
                )}
                {component.links.length > 0 && (
                  <ul>
                    {component.links.map((url) => (
                      <li key={url}>
                        <a
                          className="break-all text-primary-text underline underline-offset-4"
                          href={url}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          {url}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {component.variants.length > 0 && (
                  <details>
                    <summary className="focus-ring cursor-pointer font-semibold">
                      Variants ({component.variants.length})
                    </summary>
                    <ul className="mt-2 flex flex-col gap-1">
                      {component.variants.slice(0, 100).map((v) => (
                        <li
                          key={v.externalId}
                          className="flex flex-wrap justify-between gap-2 border-t pt-1"
                        >
                          <span className="break-words">{v.name}</span>
                          <span className="text-muted-foreground">{size(v.size)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              <div className="flex items-start justify-center rounded-menu border bg-surface p-3">
                {component.previewAssetId ? (
                  // The image is served by the app after an access check, not by a public address.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl(component.previewAssetId)}
                    alt={`Preview of ${component.name}`}
                    className="max-h-48 max-w-full object-contain"
                  />
                ) : (
                  <p className="text-center text-label font-normal text-muted-foreground">
                    No preview image was exported.
                  </p>
                )}
              </div>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
