import { AppError } from "@/lib/errors";

const MiB = 1024 * 1024;

/** Single source of truth. The storage bucket limits in the migrations must match. */
export const UPLOAD_LIMITS = {
  importFileBytes: 50 * MiB,
  assetFileBytes: 10 * MiB,
  archive: {
    maxEntries: 5_000,
    maxEntryBytes: 50 * MiB,
    maxTotalBytes: 500 * MiB,
    maxCompressionRatio: 100,
  },
} as const;

export interface ArchiveEntry {
  path: string;
  compressedBytes: number;
  uncompressedBytes: number;
}

/**
 * Pre-flight check on an archive's directory listing. Declared sizes can lie, so an extractor
 * must ALSO count bytes while inflating and abort at these limits.
 */
export function assertArchiveWithinLimits(
  entries: readonly ArchiveEntry[],
  limits: { [K in keyof typeof UPLOAD_LIMITS.archive]: number } = UPLOAD_LIMITS.archive,
): void {
  const tooBig = (why: string) => new AppError("payload_too_large", `Archive rejected: ${why}`);
  if (entries.length > limits.maxEntries) throw tooBig("too many files");

  let total = 0;
  for (const entry of entries) {
    const segments = entry.path.split(/[\\/]/);
    if (
      /^([\\/]|[a-z]:)/i.test(entry.path) ||
      segments.includes("..") ||
      entry.path.includes("\0")
    ) {
      throw new AppError("unsafe_content", "Archive rejected: unsafe file path");
    }
    if (entry.uncompressedBytes > limits.maxEntryBytes) throw tooBig("a file is too large");
    if (
      entry.uncompressedBytes > MiB &&
      entry.uncompressedBytes / Math.max(entry.compressedBytes, 1) > limits.maxCompressionRatio
    ) {
      throw tooBig("suspicious compression ratio");
    }
    total += entry.uncompressedBytes;
    if (total > limits.maxTotalBytes) throw tooBig("total size is too large");
  }
}
