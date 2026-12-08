import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

/**
 * Minimal stand-in for what Supabase provides before our migrations run. It mirrors Supabase's
 * permissive default grants so the tests prove that the migrations revoke them.
 */
const SUPABASE_SHIM = /* sql */ `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz,
    encrypted_password text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text not null, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated, service_role;
  grant all on storage.objects to anon, authenticated, service_role;

  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

export type Actor = { user: string } | "anon" | "service_role";

export async function createTestDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE_SHIM);
  const dir = join(process.cwd(), "supabase/migrations");
  for (const file of readdirSync(dir).sort()) {
    await db.exec(readFileSync(join(dir, file), "utf8"));
  }

  /** Runs one statement as the given actor, as the Supabase API would. */
  async function as<T = Record<string, unknown>>(
    actor: Actor,
    sql: string,
    params: unknown[] = [],
  ) {
    const role = typeof actor === "string" ? actor : "authenticated";
    const sub = typeof actor === "string" ? "" : actor.user;
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [sub]);
    await db.exec(`set role ${role}`);
    try {
      return await db.query<T>(sql, params);
    } finally {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub', '', false)");
    }
  }

  return { db, as };
}
