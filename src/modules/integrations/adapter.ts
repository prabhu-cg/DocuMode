import type { z } from "zod";
import type { DesignSystemDocument } from "@/modules/canonical";

export type Capability =
  | "pages"
  | "components"
  | "variants"
  | "properties"
  | "tokens"
  | "typography"
  | "effects"
  | "assets";

export type SupportLevel = "full" | "partial" | "none";

/** What a source returned, byte for byte. Stored unchanged as the import snapshot. */
export interface RawSnapshot {
  externalId: string;
  capturedAt: string;
  contentType: "application/json" | "application/zip";
  bytes: Uint8Array;
}

export interface AdapterContext {
  signal: AbortSignal;
  /** The only permitted network access for adapters: SSRF-guarded and size-capped. */
  fetchExternal(url: string, options: { maxBytes: number }): Promise<Uint8Array>;
}

/**
 * Implemented once per source (design tool, file format, API). All source-specific knowledge
 * stays behind this interface; the rest of the app sees only the canonical model.
 */
export interface SourceAdapter<Config = unknown> {
  readonly id: string;
  readonly displayName: string;
  /** Bump whenever `normalise` output can change for identical input. */
  readonly version: string;
  readonly capabilities: Readonly<Record<Capability, SupportLevel>>;
  /** Validates the non-secret settings stored in `sources.config`. */
  readonly configSchema: z.ZodType<Config>;

  /** Acquire raw data. Performs I/O. */
  capture(config: Config, context: AdapterContext): Promise<RawSnapshot>;

  /** Raw to canonical. Deterministic and free of I/O, so snapshots can be re-processed. */
  normalise(snapshot: RawSnapshot): Promise<DesignSystemDocument>;
}
