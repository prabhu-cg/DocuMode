import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "../support/database";

type Db = Awaited<ReturnType<typeof createTestDatabase>>;

const TABLES = [
  "assets",
  "audit_events",
  "component_properties",
  "component_variants",
  "components",
  "contact_messages",
  "design_systems",
  "doc_blocks",
  "doc_pages",
  "import_jobs",
  "import_snapshots",
  "profiles",
  "publications",
  "source_relationships",
  "sources",
  "subscriptions",
  "tokens",
  "waitlist_entries",
  "workspace_invitations",
  "workspace_members",
  "workspaces",
];

let ctx: Db;
const alice = { user: randomUUID() }; // owner of A
const bob = { user: randomUUID() }; // owner of B
const vera = { user: randomUUID() }; // viewer in A
const eddie = { user: randomUUID() }; // editor in A
const adam = { user: randomUUID() }; // admin in A

let wsA: string;
let wsB: string;
let dsA: string;
let dsB: string;
let sourceA: string;

async function id(actor: Parameters<Db["as"]>[0], sql: string, params: unknown[]) {
  const result = await ctx.as<{ id: string }>(actor, sql, params);
  return result.rows[0]!.id;
}

const insertDesignSystem = `insert into public.design_systems (workspace_id, name, slug)
  values ($1, $2, $2) returning id`;
const insertSource = `insert into public.sources (workspace_id, design_system_id, adapter_id, display_name)
  values ($1, $2, 'fixture', 'Fixture') returning id`;

beforeAll(async () => {
  ctx = await createTestDatabase();
  for (const user of [alice, bob, vera, eddie, adam]) {
    await ctx.db.query("insert into auth.users (id) values ($1)", [user.user]);
  }
  wsA = await id(alice, "select public.create_workspace('A', 'a') as id", []);
  wsB = await id(bob, "select public.create_workspace('B', 'b') as id", []);
  for (const [user, role] of [
    [vera, "viewer"],
    [eddie, "editor"],
    [adam, "admin"],
  ] as const) {
    await ctx.as(
      alice,
      "insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, $3)",
      [wsA, user.user, role],
    );
  }
  dsA = await id(alice, insertDesignSystem, [wsA, "system-a"]);
  dsB = await id(bob, insertDesignSystem, [wsB, "system-b"]);
  sourceA = await id(eddie, insertSource, [wsA, dsA]);
});

afterAll(async () => {
  await ctx.db.close();
});

describe("schema", () => {
  it("creates every required table with RLS enabled", async () => {
    const { rows } = await ctx.db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname`,
    );
    expect(rows.map((r) => r.relname)).toEqual(TABLES);
    expect(rows.filter((r) => !r.relrowsecurity)).toEqual([]);
  });

  it("covers every foreign key with an index", async () => {
    const { rows } = await ctx.db.query(`
      select c.conname from pg_constraint c
      where c.contype = 'f' and c.connamespace = 'public'::regnamespace
        and not exists (select 1 from pg_index i where i.indrelid = c.conrelid
          and i.indpred is null
          and (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(c.conkey)] = c.conkey)`);
    expect(rows).toEqual([]);
  });

  it("creates private storage buckets", async () => {
    const { rows } = await ctx.db.query("select id, public from storage.buckets order by id");
    expect(rows).toEqual([
      { id: "assets", public: false },
      { id: "imports", public: false },
    ]);
  });

  it("creates a profile, owner membership and free subscription", async () => {
    const { rows } = await ctx.as(
      alice,
      `select m.role, s.plan from public.workspace_members m
       join public.subscriptions s using (workspace_id)
       where m.workspace_id = $1 and m.user_id = $2`,
      [wsA, alice.user],
    );
    expect(rows).toEqual([{ role: "owner", plan: "free" }]);
  });
});

describe("workspace isolation", () => {
  it.each(TABLES)("denies anonymous access to %s", async (table) => {
    await expect(ctx.as("anon", `select * from public.${table}`)).rejects.toThrow(
      /permission denied/,
    );
  });

  it("shows a user only their own workspace", async () => {
    const { rows } = await ctx.as(bob, "select id from public.workspaces");
    expect(rows).toEqual([{ id: wsB }]);
    const systems = await ctx.as(bob, "select id from public.design_systems");
    expect(systems.rows).toEqual([{ id: dsB }]);
    const audit = await ctx.as(bob, "select 1 from public.audit_events where workspace_id = $1", [
      wsA,
    ]);
    expect(audit.rows).toEqual([]);
  });

  it("blocks writes into another workspace", async () => {
    await expect(ctx.as(bob, insertDesignSystem, [wsA, "intruder"])).rejects.toThrow(
      /row-level security/,
    );
    const update = await ctx.as(bob, "update public.design_systems set name = 'x' where id = $1", [
      dsA,
    ]);
    expect(update.affectedRows).toBe(0);
    const remove = await ctx.as(bob, "delete from public.workspaces where id = $1", [wsA]);
    expect(remove.affectedRows).toBe(0);
  });

  it("blocks a row that claims one workspace but points into another", async () => {
    await expect(ctx.as(bob, insertSource, [wsB, dsA])).rejects.toThrow(/foreign key/);
  });

  it("does not let anyone add themselves to a workspace", async () => {
    await expect(
      ctx.as(
        bob,
        "insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'owner')",
        [wsA, bob.user],
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("makes workspace_id immutable, even for a member of both", async () => {
    await expect(
      ctx.as("service_role", "update public.design_systems set workspace_id = $1 where id = $2", [
        wsB,
        dsA,
      ]),
    ).rejects.toThrow(/immutable/);
  });

  it("scopes raw import files to workspace members", async () => {
    await ctx.db.query("insert into storage.objects (bucket_id, name) values ('imports', $1)", [
      `${wsA}/raw.json`,
    ]);
    expect((await ctx.as(vera, "select name from storage.objects")).rows).toHaveLength(1);
    expect((await ctx.as(bob, "select name from storage.objects")).rows).toHaveLength(0);
    await expect(
      ctx.as(alice, "insert into storage.objects (bucket_id, name) values ('imports', $1)", [
        `${wsA}/x`,
      ]),
    ).rejects.toThrow(/row-level security/);
  });
});

describe("roles", () => {
  it("lets a viewer read but not write", async () => {
    expect((await ctx.as(vera, "select id from public.design_systems")).rows).toHaveLength(1);
    await expect(ctx.as(vera, insertDesignSystem, [wsA, "nope"])).rejects.toThrow(
      /row-level security/,
    );
  });

  it("lets an editor author but not delete design systems or publish", async () => {
    const remove = await ctx.as(eddie, "delete from public.design_systems where id = $1", [dsA]);
    expect(remove.affectedRows).toBe(0);
    await expect(
      ctx.as(
        eddie,
        "insert into public.publications (workspace_id, design_system_id, version, slug) values ($1, $2, 1, 'a')",
        [wsA, dsA],
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("stops an admin from creating or removing owners", async () => {
    await expect(
      ctx.as(adam, "update public.workspace_members set role = 'owner' where user_id = $1", [
        adam.user,
      ]),
    ).rejects.toThrow(/row-level security/);
    const remove = await ctx.as(adam, "delete from public.workspace_members where user_id = $1", [
      alice.user,
    ]);
    expect(remove.affectedRows).toBe(0);
  });

  it("keeps at least one owner", async () => {
    await expect(
      ctx.as(
        alice,
        "delete from public.workspace_members where user_id = $1 and workspace_id = $2",
        [alice.user, wsA],
      ),
    ).rejects.toThrow(/at least one owner/);
  });

  it.each([
    "components",
    "tokens",
    "assets",
    "import_jobs",
    "import_snapshots",
    "subscriptions",
    "audit_events",
  ])("reserves writes to %s for the server", async (table) => {
    await expect(ctx.as(alice, `delete from public.${table}`)).rejects.toThrow(/permission denied/);
  });

  it("restricts the audit log to admins and owners", async () => {
    expect((await ctx.as(adam, "select 1 from public.audit_events")).rows.length).toBeGreaterThan(
      0,
    );
    expect((await ctx.as(vera, "select 1 from public.audit_events")).rows).toHaveLength(0);
  });
});

describe("invitations", () => {
  const ivy = { user: randomUUID() };
  const mallory = { user: randomUUID() };
  const insert = `insert into public.workspace_invitations (workspace_id, email, role, token_hash)
    values ($1, $2, $3, encode(sha256(convert_to($4, 'UTF8')), 'hex'))`;
  const accept = "select public.accept_invitation($1) as slug";
  const peek = "select * from public.get_invitation($1)";

  beforeAll(async () => {
    for (const [user, email] of [
      [ivy, "Ivy@Example.com"],
      [mallory, "mallory@example.com"],
    ] as const) {
      await ctx.db.query(
        "insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())",
        [user.user, email],
      );
    }
    await ctx.as(adam, insert, [wsA, "ivy@example.com", "editor", "good-token"]);
  });

  it("is managed by admins only, and never grants ownership", async () => {
    for (const actor of [vera, eddie, bob]) {
      await expect(ctx.as(actor, insert, [wsA, "x@example.com", "viewer", "t1"])).rejects.toThrow(
        /row-level security/,
      );
      expect((await ctx.as(actor, "select 1 from public.workspace_invitations")).rows).toEqual([]);
    }
    await expect(ctx.as(alice, insert, [wsA, "x@example.com", "owner", "t2"])).rejects.toThrow(
      /check constraint/,
    );
  });

  it("does not let a client choose the expiry or mark acceptance", async () => {
    await expect(
      ctx.as(
        adam,
        "update public.workspace_invitations set expires_at = now() + interval '1 year'",
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      ctx.as(adam, "update public.workspace_invitations set accepted_at = now()"),
    ).rejects.toThrow(/permission denied/);
  });

  it("refuses anonymous callers", async () => {
    await expect(ctx.as("anon", peek, ["good-token"])).rejects.toThrow(/permission denied/);
    await expect(ctx.as("anon", accept, ["good-token"])).rejects.toThrow(/permission denied/);
  });

  it("reveals nothing and admits nobody with the wrong email", async () => {
    expect((await ctx.as(mallory, peek, ["good-token"])).rows).toEqual([
      { status: "wrong_email", workspace_name: null, invited_role: null },
    ]);
    await expect(ctx.as(mallory, accept, ["good-token"])).rejects.toThrow(/invitation_invalid/);
  });

  it("admits the invited person once, matching email without regard to case", async () => {
    expect((await ctx.as(ivy, peek, ["good-token"])).rows).toEqual([
      { status: "ready", workspace_name: "A", invited_role: "editor" },
    ]);
    expect((await ctx.as(ivy, accept, ["good-token"])).rows).toEqual([{ slug: "a" }]);
    const member = await ctx.as(
      ivy,
      "select role from public.workspace_members where user_id = $1",
      [ivy.user],
    );
    expect(member.rows).toEqual([{ role: "editor" }]);
    await expect(ctx.as(ivy, accept, ["good-token"])).rejects.toThrow(/invitation_invalid/);
  });

  it.each([
    ["revoked", "set revoked_at = now()"],
    ["expired", "set expires_at = now() - interval '1 second'"],
  ])("rejects a %s link", async (token, change) => {
    await ctx.as(adam, insert, [wsA, "mallory@example.com", "viewer", token]);
    await ctx.db.query(
      `update public.workspace_invitations ${change}
       where token_hash = encode(sha256(convert_to($1, 'UTF8')), 'hex')`,
      [token],
    );
    await expect(ctx.as(mallory, accept, [token])).rejects.toThrow(/invitation_invalid/);
    // Clear the pending slot for the next case.
    await ctx.db.query(
      "update public.workspace_invitations set revoked_at = now() where revoked_at is null and accepted_at is null",
    );
  });

  it("shows co-members each other's email, and outsiders nothing", async () => {
    const emails = "select email from public.profiles where id = $1";
    expect((await ctx.as(adam, emails, [ivy.user])).rows).toEqual([{ email: "ivy@example.com" }]);
    expect((await ctx.as(bob, emails, [ivy.user])).rows).toEqual([]);
    await expect(
      ctx.as(ivy, "update public.profiles set email = 'x@y.z' where id = $1", [ivy.user]),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("website submissions", () => {
  it.each(["waitlist_entries", "contact_messages"])(
    "keeps %s from every client role",
    async (table) => {
      for (const actor of ["anon", alice] as const) {
        await expect(ctx.as(actor, `select * from public.${table}`)).rejects.toThrow(
          /permission denied/,
        );
        await expect(ctx.as(actor, `delete from public.${table}`)).rejects.toThrow(
          /permission denied/,
        );
      }
    },
  );

  it("stores one waitlist entry per address", async () => {
    const insert = "insert into public.waitlist_entries (email, source) values ($1, 'home')";
    await ctx.as("service_role", insert, ["a@example.com"]);
    await expect(ctx.as("service_role", insert, ["a@example.com"])).rejects.toThrow(/duplicate/);
    await expect(ctx.as("service_role", insert, ["A@example.com"])).rejects.toThrow(/check/);
  });
});

describe("passwords", () => {
  const read = "select encrypted_password from auth.users where id = $1";

  it("are never stored, whether set at sign-up or later", async () => {
    const user = randomUUID();
    await ctx.db.query("insert into auth.users (id, encrypted_password) values ($1, 'hash')", [
      user,
    ]);
    expect((await ctx.db.query(read, [user])).rows).toEqual([{ encrypted_password: "" }]);
    await ctx.db.query("update auth.users set encrypted_password = 'hash2' where id = $1", [user]);
    expect((await ctx.db.query(read, [user])).rows).toEqual([{ encrypted_password: "" }]);
  });
});

describe("integrity", () => {
  let snapshot: string;

  it("records who did what", async () => {
    const { rows } = await ctx.as(
      alice,
      "select actor_id, action from public.audit_events where entity_id = $1",
      [sourceA],
    );
    expect(rows).toEqual([{ actor_id: eddie.user, action: "source.created" }]);
  });

  it("keeps import snapshots immutable", async () => {
    snapshot = await id(
      "service_role",
      `insert into public.import_snapshots (workspace_id, source_id, adapter_version,
         canonical_schema_version, raw_storage_path, canonical_storage_path, checksum_sha256,
         byte_size, created_by)
       values ($1, $2, '1', '1.0.0', 'r', 'c', $3, 1, $4) returning id`,
      [wsA, sourceA, "a".repeat(64), eddie.user],
    );
    await expect(
      ctx.as("service_role", "update public.import_snapshots set byte_size = 2 where id = $1", [
        snapshot,
      ]),
    ).rejects.toThrow(/immutable/);
  });

  it("allows an account to be deleted without rewriting history", async () => {
    await ctx.db.query("delete from auth.users where id = $1", [eddie.user]);
    const { rows } = await ctx.db.query(
      "select created_by from public.import_snapshots where id = $1",
      [snapshot],
    );
    expect(rows).toEqual([{ created_by: null }]);
  });

  it("keeps the audit log append-only", async () => {
    await expect(ctx.as("service_role", "delete from public.audit_events")).rejects.toThrow(
      /append-only/,
    );
  });

  it("enforces rate limits, callable by the server only", async () => {
    const call = "select public.consume_rate_limit('k', 2, 60) as ok";
    await expect(ctx.as(alice, call)).rejects.toThrow(/permission denied/);
    const results = [];
    for (let i = 0; i < 3; i++) {
      results.push((await ctx.as<{ ok: boolean }>("service_role", call)).rows[0]!.ok);
    }
    expect(results).toEqual([true, true, false]);
  });

  it("deletes a whole workspace, keeping its audit trail", async () => {
    const refused = await ctx.as(adam, "delete from public.workspaces where id = $1 returning id", [
      wsA,
    ]);
    expect(refused.rows).toEqual([]);
    const removed = await ctx.as(alice, "delete from public.workspaces where id = $1", [wsA]);
    expect(removed.affectedRows).toBe(1);
    for (const table of ["design_systems", "sources", "import_snapshots", "workspace_members"]) {
      const { rows } = await ctx.db.query(`select 1 from public.${table} where workspace_id = $1`, [
        wsA,
      ]);
      expect(rows, table).toEqual([]);
    }
    const audit = await ctx.db.query("select 1 from public.audit_events where workspace_id = $1", [
      wsA,
    ]);
    expect(audit.rows.length).toBeGreaterThan(0);
  });
});
