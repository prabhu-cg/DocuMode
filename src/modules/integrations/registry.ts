import { AppError } from "@/lib/errors";
import { DesignSystemDocument } from "@/modules/canonical";
import type { RawSnapshot, SourceAdapter } from "./adapter";

export function createAdapterRegistry(adapters: readonly SourceAdapter[]) {
  const byId = new Map<string, SourceAdapter>();
  for (const adapter of adapters) {
    if (byId.has(adapter.id)) throw new Error(`Duplicate source adapter: ${adapter.id}`);
    byId.set(adapter.id, adapter);
  }
  return {
    list: () => [...byId.values()],
    get(id: string): SourceAdapter {
      const adapter = byId.get(id);
      if (!adapter) throw new AppError("not_found", "Unknown source type");
      return adapter;
    },
  };
}

/** Adapter output is untrusted until it passes the canonical schema. */
export async function normaliseSnapshot(
  adapter: SourceAdapter,
  snapshot: RawSnapshot,
): Promise<DesignSystemDocument> {
  const result = DesignSystemDocument.safeParse(await adapter.normalise(snapshot));
  if (!result.success) {
    throw new AppError("validation_failed", "The imported data could not be understood", {
      cause: result.error,
    });
  }
  return result.data;
}
