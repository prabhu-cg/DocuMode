import { dbError, type Db } from "@/lib/db";

/** Pages through a query: PostgREST caps one response, and silent truncation would be a bug. */
export async function selectAll<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: { code?: string; message: string } | null }>,
): Promise<T[]> {
  const size = 1000;
  const all: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw dbError(error);
    all.push(...(data ?? []));
    if (!data || data.length < size) return all;
  }
}

export interface DesignComponent {
  id: string;
  sourceId: string;
  externalId: string;
  name: string;
  kind: "component" | "component-set";
  description: string | null;
  pagePath: string[];
  size: { width: number; height: number } | null;
  links: string[];
  previewAssetId: string | null;
  removed: boolean;
  properties: {
    externalId: string;
    name: string;
    type: string;
    defaultValue: unknown;
    options: string[] | null;
  }[];
  variants: {
    externalId: string;
    name: string;
    /** property external id → value */
    propertyValues: Record<string, string>;
    size: { width: number; height: number } | null;
  }[];
  /** Ids of tokens this component uses, from the source file. */
  tokenIds: string[];
  /** Components that appear inside this one. */
  instanceOf: string[];
}

export type TokenValueView =
  | { mode: string; kind: "literal"; value: unknown }
  | { mode: string; kind: "alias"; tokenId: string | null; name: string };

export interface DesignToken {
  id: string;
  sourceId: string;
  externalId: string;
  name: string;
  groupPath: string[];
  type: string;
  description: string | null;
  codeSyntax: { web?: string; android?: string; ios?: string } | null;
  values: TokenValueView[];
}

export interface DesignData {
  designSystem: { id: string; name: string; description: string | null; template: string };
  sources: { id: string; name: string; capturedAt: string | null }[];
  components: DesignComponent[];
  tokens: DesignToken[];
  assets: {
    id: string;
    externalId: string;
    name: string;
    mediaType: string;
    sourceId: string | null;
  }[];
}

type Json = unknown;
const asSize = (value: Json) => {
  const v = value as { width?: unknown; height?: unknown } | null;
  return v && typeof v.width === "number" && typeof v.height === "number"
    ? { width: v.width, height: v.height }
    : null;
};

/**
 * Everything imported for a design system, in one shape that generation, preview, publishing and
 * export all read. Runs as the caller, so Row Level Security decides what is visible.
 */
export async function loadDesignData(db: Db, designSystemId: string): Promise<DesignData> {
  const dsResult = await db
    .from("design_systems")
    .select("id, name, description, template")
    .eq("id", designSystemId)
    .maybeSingle();
  if (dsResult.error) throw dbError(dsResult.error);
  if (!dsResult.data) throw dbError({ code: "PGRST116", message: "design system not found" });

  const [sources, components, properties, variants, tokens, assets, relationships, snapshots] =
    await Promise.all([
      selectAll((from, to) =>
        db
          .from("sources")
          .select("id, display_name")
          .eq("design_system_id", designSystemId)
          .order("created_at")
          .range(from, to),
      ),
      selectAll((from, to) =>
        db
          .from("components")
          .select(
            "id, source_id, external_id, name, kind, description, page_path, size, links, preview_external_id, removed_at",
          )
          .eq("design_system_id", designSystemId)
          .order("name")
          .order("external_id")
          .range(from, to),
      ),
      selectAll((from, to) =>
        db
          .from("component_properties")
          .select(
            "component_id, external_id, name, type, default_value, options, position, components!inner(design_system_id)",
          )
          .eq("components.design_system_id", designSystemId)
          .order("position")
          .order("id")
          .range(from, to),
      ),
      selectAll((from, to) =>
        db
          .from("component_variants")
          .select(
            "component_id, external_id, name, property_values, size, position, components!inner(design_system_id)",
          )
          .eq("components.design_system_id", designSystemId)
          .order("position")
          .order("id")
          .range(from, to),
      ),
      selectAll((from, to) =>
        db
          .from("tokens")
          .select(
            "id, source_id, external_id, name, group_path, type, values, description, code_syntax",
          )
          .eq("design_system_id", designSystemId)
          .is("removed_at", null)
          .order("group_path")
          .order("name")
          .order("external_id")
          .range(from, to),
      ),
      selectAll((from, to) =>
        db
          .from("assets")
          .select("id, source_id, external_id, name, media_type")
          .eq("design_system_id", designSystemId)
          .eq("scan_status", "clean")
          .range(from, to),
      ),
      selectAll((from, to) =>
        db
          .from("source_relationships")
          .select("source_id, type, from_external_id, to_external_id")
          .eq("design_system_id", designSystemId)
          .in("type", ["uses-token", "instance-of"])
          .order("id")
          .range(from, to),
      ),
      selectAll((from, to) =>
        db
          .from("import_snapshots")
          .select("source_id, created_at, sources!inner(design_system_id)")
          .eq("sources.design_system_id", designSystemId)
          .order("created_at", { ascending: false })
          .range(from, to),
      ),
    ]);

  const key = (sourceId: string, externalId: string) => `${sourceId}\u0000${externalId}`;
  const componentByKey = new Map(components.map((c) => [key(c.source_id, c.external_id), c]));
  const tokenByKey = new Map(tokens.map((t) => [key(t.source_id, t.external_id), t]));
  const assetByKey = new Map(
    assets
      .filter((a) => a.source_id && a.external_id)
      .map((a) => [key(a.source_id!, a.external_id!), a]),
  );

  const tokenIdsOf = new Map<string, Set<string>>();
  const instancesOf = new Map<string, Set<string>>();
  for (const r of relationships) {
    const from = componentByKey.get(key(r.source_id, r.from_external_id));
    if (!from) continue;
    if (r.type === "uses-token") {
      const token = tokenByKey.get(key(r.source_id, r.to_external_id));
      if (token)
        (tokenIdsOf.get(from.id) ?? tokenIdsOf.set(from.id, new Set()).get(from.id)!).add(token.id);
    } else {
      const target = componentByKey.get(key(r.source_id, r.to_external_id));
      if (target)
        (instancesOf.get(from.id) ?? instancesOf.set(from.id, new Set()).get(from.id)!).add(
          target.id,
        );
    }
  }

  const propertiesOf = new Map<string, typeof properties>();
  for (const p of properties)
    (
      propertiesOf.get(p.component_id) ?? propertiesOf.set(p.component_id, []).get(p.component_id)!
    ).push(p);
  const variantsOf = new Map<string, typeof variants>();
  for (const v of variants)
    (
      variantsOf.get(v.component_id) ?? variantsOf.set(v.component_id, []).get(v.component_id)!
    ).push(v);

  const latest = new Map<string, string>();
  for (const s of snapshots) if (!latest.has(s.source_id)) latest.set(s.source_id, s.created_at);

  return {
    designSystem: {
      id: dsResult.data.id,
      name: dsResult.data.name,
      description: dsResult.data.description,
      template: dsResult.data.template,
    },
    sources: sources.map((s) => ({
      id: s.id,
      name: s.display_name,
      capturedAt: latest.get(s.id) ?? null,
    })),
    components: components.map((c) => ({
      id: c.id,
      sourceId: c.source_id,
      externalId: c.external_id,
      name: c.name,
      kind: c.kind === "component-set" ? "component-set" : "component",
      description: c.description,
      pagePath: c.page_path,
      size: asSize(c.size),
      links: Array.isArray(c.links)
        ? c.links.filter((l): l is string => typeof l === "string")
        : [],
      previewAssetId: c.preview_external_id
        ? (assetByKey.get(key(c.source_id, c.preview_external_id))?.id ?? null)
        : null,
      removed: c.removed_at !== null,
      properties: (propertiesOf.get(c.id) ?? []).map((p) => ({
        externalId: p.external_id,
        name: p.name,
        type: p.type,
        defaultValue: p.default_value,
        options: Array.isArray(p.options) ? p.options.map(String) : null,
      })),
      variants: (variantsOf.get(c.id) ?? []).map((v) => ({
        externalId: v.external_id,
        name: v.name,
        propertyValues: (v.property_values ?? {}) as Record<string, string>,
        size: asSize(v.size),
      })),
      tokenIds: [...(tokenIdsOf.get(c.id) ?? [])],
      instanceOf: [...(instancesOf.get(c.id) ?? [])],
    })),
    tokens: tokens.map((t) => ({
      id: t.id,
      sourceId: t.source_id,
      externalId: t.external_id,
      name: t.name,
      groupPath: t.group_path,
      type: t.type,
      description: t.description,
      codeSyntax: t.code_syntax as DesignToken["codeSyntax"],
      values: (Array.isArray(t.values) ? t.values : []).map((entry): TokenValueView => {
        const e = entry as {
          mode: string;
          value: { kind: string; value?: unknown; tokenId?: string };
        };
        if (e.value.kind === "alias") {
          const target = tokenByKey.get(key(t.source_id, e.value.tokenId ?? ""));
          return {
            mode: e.mode,
            kind: "alias",
            tokenId: target?.id ?? null,
            name: target ? [...target.group_path, target.name].join(" / ") : "unknown token",
          };
        }
        return { mode: e.mode, kind: "literal", value: e.value.value };
      }),
    })),
    assets: assets.map((a) => ({
      id: a.id,
      externalId: a.external_id ?? "",
      name: a.name,
      mediaType: a.media_type,
      sourceId: a.source_id,
    })),
  };
}
