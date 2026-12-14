import "server-only";
import { AppError } from "@/lib/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/** Where raw and processed import data live. A seam so tests need no real Storage. */
export interface ImportStorage {
  /** A one-time upload address for the browser. The server chose the path. */
  createSignedUpload(bucket: string, path: string): Promise<{ path: string; token: string }>;
  download(bucket: string, path: string, maxBytes: number): Promise<Uint8Array>;
  upload(bucket: string, path: string, bytes: Uint8Array, contentType: string): Promise<void>;
  remove(bucket: string, paths: string[]): Promise<void>;
}

const unavailable = (cause: unknown) =>
  new AppError("internal", "File storage is not available right now. Please try again.", { cause });

export function createSupabaseImportStorage(
  admin: ReturnType<typeof createSupabaseAdminClient> = createSupabaseAdminClient(),
): ImportStorage {
  return {
    async createSignedUpload(bucket, path) {
      const { data, error } = await admin.storage.from(bucket).createSignedUploadUrl(path);
      if (error || !data) throw unavailable(error);
      return { path: data.path, token: data.token };
    },
    async download(bucket, path, maxBytes) {
      const { data, error } = await admin.storage.from(bucket).download(path);
      if (error || !data) {
        throw new AppError("not_found", "The uploaded file could not be found. Upload it again.", {
          cause: error,
        });
      }
      if (data.size > maxBytes) {
        throw new AppError("payload_too_large", "That file is too large to import.");
      }
      return new Uint8Array(await data.arrayBuffer());
    },
    async upload(bucket, path, bytes, contentType) {
      const { error } = await admin.storage
        .from(bucket)
        .upload(path, bytes, { contentType, upsert: true });
      if (error) throw unavailable(error);
    },
    async remove(bucket, paths) {
      if (paths.length === 0) return;
      await admin.storage.from(bucket).remove(paths); // Best effort: a leftover file is harmless.
    },
  };
}
