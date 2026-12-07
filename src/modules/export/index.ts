import type { DesignSystemDocument } from "@/modules/canonical";

/** Export services consume only the canonical model, never source-specific data. */
export interface Exporter {
  readonly id: string;
  readonly mediaType: string;
  readonly fileExtension: string;
  export(document: DesignSystemDocument): Promise<Uint8Array>;
}
