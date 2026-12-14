import { createHash } from "node:crypto";

/**
 * A UUID that is always the same for the same key. The example has no database, but the block
 * schema (and so the renderer) refers to components, tokens and images by UUID, so the example needs
 * real ones, and they must not change between requests. Version 4 layout, so strict validators accept it.
 */
export function stableUuid(key: string): string {
  const h = createHash("sha256").update(`documode-example:${key}`).digest("hex");
  const variant = "89ab"[Number.parseInt(h[16]!, 16) % 4]!;
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
