import { createHash } from "node:crypto";
import { stableStringify } from "@/lib/stable-json";
import type { Asset, Component, DesignSystemDocument, Token } from "@/modules/canonical";

export const contentHash = (value: unknown) =>
  createHash("sha256").update(stableStringify(value)).digest("hex");

type Field<T> =
  | { status: "available"; value: T }
  | { status: "unavailable"; reason?: string | undefined }
  | { status: "unsupported" };

/** A fact becomes a column value, and its absence becomes a recorded reason. */
function unwrap<T>(name: string, field: Field<T>, status: Record<string, string>): T | null {
  if (field.status === "available") return field.value;
  status[name] = field.status;
  return null;
}

export interface ComponentRow {
  external_id: string;
  kind: string;
  name: string;
  description: string | null;
  page_path: string[];
  provenance: Record<string, unknown>;
  field_status: Record<string, string>;
  size: { width: number; height: number } | null;
  preview_external_id: string | null;
  links: string[] | null;
  content_hash: string;
  properties: {
    external_id: string;
    name: string;
    type: string;
    default_value: unknown;
    options: unknown;
    field_status: Record<string, string>;
  }[];
  variants: {
    external_id: string;
    name: string;
    property_values: Record<string, string>;
    provenance: Record<string, unknown>;
    size: { width: number; height: number } | null;
  }[];
}

export interface TokenRow {
  external_id: string;
  name: string;
  group_path: string[];
  type: string;
  values: unknown;
  description: string | null;
  code_syntax: Record<string, string> | null;
  provenance: Record<string, unknown>;
  field_status: Record<string, string>;
  content_hash: string;
}

export interface AssetRow {
  external_id: string;
  name: string;
  media_type: Asset["mediaType"];
  byte_size: number;
  checksum_sha256: string;
  provenance: Record<string, unknown>;
}

export interface RelationshipRow {
  type: string;
  from_external_id: string;
  to_external_id: string;
}

function provenanceOf(doc: DesignSystemDocument, externalId: string, extra: object = {}) {
  return {
    externalId,
    adapter: `${doc.source.adapterId}@${doc.source.adapterVersion}`,
    sourceFile: doc.metadata.name,
    capturedAt: doc.source.capturedAt,
    ...extra,
  };
}

export function toComponentRows(doc: DesignSystemDocument): ComponentRow[] {
  const pages = new Map(doc.pages.map((page) => [page.id, page]));
  const assets = new Map(doc.assets.map((asset) => [asset.id, asset]));

  return doc.components.map((component: Component): ComponentRow => {
    const status: Record<string, string> = {};
    const properties = unwrap("properties", component.properties, status) ?? [];
    const variants = unwrap("variants", component.variants, status) ?? [];
    const keyOfProperty = new Map(properties.map((p) => [p.id, p.provenance.externalId]));
    const page = component.pageId ? pages.get(component.pageId) : undefined;
    const preview = component.previewAssetId ? assets.get(component.previewAssetId) : undefined;

    return {
      external_id: component.provenance.externalId,
      kind: component.kind,
      name: component.name,
      description: unwrap("description", component.description, status),
      page_path: page ? [page.name] : [],
      provenance: provenanceOf(doc, component.provenance.externalId, {
        pageId: page?.provenance.externalId ?? null,
      }),
      field_status: status,
      size: unwrap("size", component.size, status),
      preview_external_id: preview?.provenance.externalId ?? null,
      links: unwrap("links", component.links, status),
      // Everything that defines the component, so a change to any of it is noticed.
      content_hash: contentHash(component),
      properties: properties.map((property) => {
        const propertyStatus: Record<string, string> = {};
        return {
          external_id: property.provenance.externalId,
          name: property.name,
          type: property.type,
          default_value: unwrap("defaultValue", property.defaultValue, propertyStatus),
          options: unwrap("options", property.options, propertyStatus),
          field_status: propertyStatus,
        };
      }),
      variants: variants.map((variant) => {
        const variantStatus: Record<string, string> = {};
        return {
          external_id: variant.provenance.externalId,
          name: variant.name,
          property_values: Object.fromEntries(
            Object.entries(variant.propertyValues).map(([id, value]) => [
              keyOfProperty.get(id) ?? id,
              value,
            ]),
          ),
          provenance: provenanceOf(doc, variant.provenance.externalId),
          size: unwrap("size", variant.size, variantStatus),
        };
      }),
    };
  });
}

export function toTokenRows(doc: DesignSystemDocument): TokenRow[] {
  return doc.tokens.map((token: Token): TokenRow => {
    const status: Record<string, string> = {};
    return {
      external_id: token.provenance.externalId,
      name: token.name,
      group_path: token.groupPath,
      type: token.type,
      values: token.values,
      description: unwrap("description", token.description, status),
      code_syntax: unwrap("codeSyntax", token.codeSyntax, status) as Record<string, string> | null,
      provenance: provenanceOf(doc, token.provenance.externalId),
      field_status: status,
      content_hash: contentHash(token),
    };
  });
}

export function toAssetRows(doc: DesignSystemDocument): AssetRow[] {
  return doc.assets.map((asset) => ({
    external_id: asset.provenance.externalId,
    name: asset.name,
    media_type: asset.mediaType,
    byte_size: asset.byteSize,
    checksum_sha256: asset.checksumSha256,
    provenance: provenanceOf(doc, asset.provenance.externalId),
  }));
}

export function toRelationshipRows(doc: DesignSystemDocument): RelationshipRow[] {
  const externalIds = new Map<string, string>();
  for (const entity of [...doc.pages, ...doc.components, ...doc.tokens, ...doc.assets]) {
    externalIds.set(entity.id, entity.provenance.externalId);
  }
  return doc.relationships.flatMap((relationship) => {
    const from = externalIds.get(relationship.fromId);
    const to = externalIds.get(relationship.toId);
    return from && to
      ? [{ type: relationship.type, from_external_id: from, to_external_id: to }]
      : [];
  });
}
