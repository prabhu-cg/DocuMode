import type { DesignSystemDocument } from "@/modules/canonical";
import type { DraftPage } from "@/modules/editing";

/** Documentation generation: a pure function of canonical data. Never overwrites edited blocks. */
export interface DocumentationGenerator {
  generate(document: DesignSystemDocument): DraftPage[];
}
