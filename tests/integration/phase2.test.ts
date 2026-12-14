import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "../support/database";

type Ctx = Awaited<ReturnType<typeof createTestDatabase>>;
let ctx: Ctx;

const alice = { user: randomUUID() }; // owner
const eddie = { user: randomUUID() }; // editor
const vera = { user: randomUUID() }; // viewer
const bob = { user: randomUUID() }; // owner of another workspace
let ws: string;
let ds: string;
let source: string;
let snapshot: string;

const rows = async <T>(actor: Parameters<Ctx["as"]>[0], sql: string, params: unknown[] = []) =>
  (await ctx.as<T>(actor, sql, params)).rows;

const component = (id: string, extra: Record<string, unknown> = {}) => ({
  external_id: id,
  kind: "component-set",
  name: `Component ${id}`,
  description: null,
  page_path: ["Actions"],
  provenance: { externalId: id },
  field_status: { description: "unavailable" },
  size: { width: 10, height: 20 },
  preview_external_id: null,
  links: [],
  content_hash: `hash-${id}`,
  properties: [
    {
      external_id: `${id}#size`,
      name: "Size",
      type: "variant",
      default_value: "md",
      options: ["sm", "md"],
    },
  ],
  variants: [
    {
      external_id: `${id}-v1`,
      name: "Size=sm",
      property_values: { [`${id}#size`]: "sm" },
      size: null,
    },
  ],
  ...extra,
});

const token = (id: string) => ({
  external_id: id,
  name: id,
  group_path: ["Colour"],
  type: "color",
  values: [{ mode: "Light", value: { kind: "literal", value: { r: 1 } } }],
  description: null,
  code_syntax: null,
  content_hash: `hash-${id}`,
});

const apply = (components: unknown[], tokens: unknown[] = [], relationships: unknown[] = []) =>
  rows<{ result: Record<string, number> }>(
    "service_role",
    "select public.apply_import($1, $2, $3, $4, $5, '[]', $6) as result",
    [
      ds,
      source,
      snapshot,
      JSON.stringify(components),
      JSON.stringify(tokens),
      JSON.stringify(relationships),
    ],
  ).then((r) => r[0]!.result);

beforeAll(async () => {
  ctx = await createTestDatabase();
  for (const u of [alice, eddie, vera, bob]) {
    await ctx.db.query("insert into auth.users (id) values ($1)", [u.user]);
  }
  ws = (await rows<{ id: string }>(alice, "select public.create_workspace('A', 'a') as id"))[0]!.id;
  await rows(bob, "select public.create_workspace('B', 'b')");
  for (const [u, role] of [
    [eddie, "editor"],
    [vera, "viewer"],
  ] as const) {
    await ctx.db.query(
      "insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, $3)",
      [ws, u.user, role],
    );
  }
  ds = (
    await rows<{ id: string }>(
      alice,
      "insert into public.design_systems (workspace_id, name, slug) values ($1, 'DS', 'ds') returning id",
      [ws],
    )
  )[0]!.id;
  source = (
    await rows<{ id: string }>(
      alice,
      "insert into public.sources (workspace_id, design_system_id, adapter_id, display_name, config) values ($1, $2, 'figma-plugin', 'File', '{\"sourceKey\":\"k1\"}') returning id",
      [ws, ds],
    )
  )[0]!.id;
  const checksum = "a".repeat(64);
  snapshot = (
    await ctx.db.query<{ id: string }>(
      "insert into public.import_snapshots (workspace_id, source_id, adapter_version, canonical_schema_version, raw_storage_path, canonical_storage_path, checksum_sha256, byte_size) values ($1, $2, '1', '1.1.0', 'r', 'c', $3, 1) returning id",
      [ws, source, checksum],
    )
  ).rows[0]!.id;
});

afterAll(() => ctx.db.close());

describe("apply_import", () => {
  it("is not callable by signed-in users", async () => {
    await expect(
      rows(alice, "select public.apply_import($1, $2, $3, '[]', '[]', '[]', '[]')", [
        ds,
        source,
        snapshot,
      ]),
    ).rejects.toThrow(/permission denied/);
    await expect(
      rows("anon", "select public.apply_import($1, $2, $3, '[]', '[]', '[]', '[]')", [
        ds,
        source,
        snapshot,
      ]),
    ).rejects.toThrow(/permission denied/);
  });

  it("adds components with their properties and variants", async () => {
    const counts = await apply([component("c1"), component("c2")], [token("t1")]);
    expect(counts).toMatchObject({ componentsAdded: 2, componentsUpdated: 0, tokensAdded: 1 });
    const [variants] = await rows<{ n: string }>(
      "service_role",
      "select count(*)::text as n from public.component_variants",
    );
    expect(variants!.n).toBe("2");
  });

  it("keeps ids stable and reports updates on a repeat import", async () => {
    const before = await rows<{ id: string }>(
      "service_role",
      "select id from public.components where external_id = 'c1'",
    );
    const counts = await apply(
      [component("c1", { name: "Renamed" }), component("c2")],
      [token("t1")],
    );
    expect(counts).toMatchObject({
      componentsAdded: 0,
      componentsUpdated: 2,
      componentsRemoved: 0,
    });
    const after = await rows<{ id: string; name: string }>(
      "service_role",
      "select id, name from public.components where external_id = 'c1'",
    );
    expect(after[0]!.id).toBe(before[0]!.id);
    expect(after[0]!.name).toBe("Renamed");
  });

  it("marks what the file no longer holds as removed, and revives it when it returns", async () => {
    expect(await apply([component("c1")], [])).toMatchObject({
      componentsRemoved: 1,
      tokensRemoved: 1,
    });
    const [removed] = await rows<{ removed_at: string | null }>(
      "service_role",
      "select removed_at from public.components where external_id = 'c2'",
    );
    expect(removed!.removed_at).not.toBeNull();
    await apply([component("c1"), component("c2")], [token("t1")]);
    const [back] = await rows<{ removed_at: string | null }>(
      "service_role",
      "select removed_at from public.components where external_id = 'c2'",
    );
    expect(back!.removed_at).toBeNull();
  });

  it("rolls back everything if any part fails", async () => {
    const bad = { ...component("c3"), kind: "not-a-kind" };
    await expect(apply([component("c9"), bad])).rejects.toThrow();
    const found = await rows(
      "service_role",
      "select 1 from public.components where external_id in ('c9', 'c3')",
    );
    expect(found).toEqual([]);
  });

  it("refuses a source from another design system", async () => {
    const other = (
      await rows<{ id: string }>(
        alice,
        "insert into public.design_systems (workspace_id, name, slug) values ($1, 'Other', 'other') returning id",
        [ws],
      )
    )[0]!.id;
    await expect(
      rows("service_role", "select public.apply_import($1, $2, $3, '[]', '[]', '[]', '[]')", [
        other,
        source,
        snapshot,
      ]),
    ).rejects.toThrow(/does not belong/);
  });

  it("rebuilds relationships from the file", async () => {
    await apply(
      [component("c1")],
      [token("t1")],
      [{ type: "uses-token", from_external_id: "c1", to_external_id: "t1" }],
    );
    await apply(
      [component("c1")],
      [token("t1")],
      [
        { type: "uses-token", from_external_id: "c1", to_external_id: "t1" },
        { type: "uses-token", from_external_id: "c1", to_external_id: "t1" },
      ],
    );
    const found = await rows("service_role", "select 1 from public.source_relationships");
    expect(found).toHaveLength(1);
  });

  it("lets members read what was imported, and nobody else", async () => {
    expect((await rows(vera, "select 1 from public.components")).length).toBeGreaterThan(0);
    expect(await rows(bob, "select 1 from public.components")).toEqual([]);
    expect(await rows(bob, "select 1 from public.source_relationships")).toEqual([]);
  });

  it("does not allow members to write imported data", async () => {
    await expect(rows(alice, "update public.components set name = 'x'")).rejects.toThrow(
      /permission denied/,
    );
  });

  it("recognises the same file by its key", async () => {
    await expect(
      rows(
        alice,
        "insert into public.sources (workspace_id, design_system_id, adapter_id, display_name, config) values ($1, $2, 'figma-plugin', 'Again', '{\"sourceKey\":\"k1\"}')",
        [ws, ds],
      ),
    ).rejects.toThrow(/duplicate key/);
  });
});

describe("save_doc_blocks", () => {
  let page: string;
  let version: string;

  const open = async () => {
    const [p] = await rows<{ updated_at: string }>(
      alice,
      "select updated_at::text from public.doc_pages where id = $1",
      [page],
    );
    return p!.updated_at;
  };
  const save = (actor: Parameters<Ctx["as"]>[0], expected: string, blocks: unknown[]) =>
    rows<{ v: string }>(
      actor,
      "select public.save_doc_blocks($1, $2::timestamptz, $3)::text as v",
      [page, expected, JSON.stringify(blocks)],
    );

  beforeAll(async () => {
    page = (
      await rows<{ id: string }>(
        alice,
        "insert into public.doc_pages (workspace_id, design_system_id, title, slug) values ($1, $2, 'Intro', 'intro') returning id",
        [ws, ds],
      )
    )[0]!.id;
    await ctx.db.query(
      "insert into public.doc_blocks (workspace_id, page_id, type, content, position, origin, basis, generation_key) values ($1, $2, 'paragraph', '{\"text\":\"Generated\"}', 0, 'generated', 'extracted', 'intro')",
      [ws, page],
    );
    version = await open();
  });

  it("only lets editors save", async () => {
    await expect(save(vera, version, [])).rejects.toThrow();
  });

  it("stamps edited_at only on blocks whose content changed", async () => {
    const [generated] = await rows<{ id: string }>(
      alice,
      "select id from public.doc_blocks where page_id = $1",
      [page],
    );
    // Unchanged: still replaceable by regeneration.
    version = (
      await save(eddie, version, [
        { id: generated!.id, type: "paragraph", content: { text: "Generated" } },
      ])
    )[0]!.v;
    let [row] = await rows<{ edited_at: string | null }>(
      alice,
      "select edited_at from public.doc_blocks where id = $1",
      [generated!.id],
    );
    expect(row!.edited_at).toBeNull();

    // Changed: protected from now on.
    version = (
      await save(eddie, version, [
        { id: generated!.id, type: "paragraph", content: { text: "Mine" } },
      ])
    )[0]!.v;
    [row] = await rows<{ edited_at: string | null }>(
      alice,
      "select edited_at from public.doc_blocks where id = $1",
      [generated!.id],
    );
    expect(row!.edited_at).not.toBeNull();
  });

  it("adds, reorders and deletes in one step", async () => {
    const [kept] = await rows<{ id: string }>(
      alice,
      "select id from public.doc_blocks where page_id = $1",
      [page],
    );
    version = (
      await save(alice, version, [
        { type: "divider", content: {} },
        { id: kept!.id, type: "paragraph", content: { text: "Mine" } },
      ])
    )[0]!.v;
    const list = await rows<{ type: string; origin: string }>(
      alice,
      "select type, origin from public.doc_blocks where page_id = $1 order by position",
      [page],
    );
    expect(list.map((b) => b.type)).toEqual(["divider", "paragraph"]);
    expect(list[0]!.origin).toBe("manual");
    version = (await save(alice, version, []))[0]!.v;
    expect(await rows(alice, "select 1 from public.doc_blocks where page_id = $1", [page])).toEqual(
      [],
    );
  });

  it("refuses to overwrite a page that changed since it was opened", async () => {
    const stale = version;
    version = (await save(alice, version, [{ type: "divider", content: {} }]))[0]!.v;
    await expect(save(eddie, stale, [])).rejects.toThrow(/changed elsewhere/);
    expect(
      await rows(alice, "select 1 from public.doc_blocks where page_id = $1", [page]),
    ).toHaveLength(1);
  });

  it("rejects a block id that belongs to another page", async () => {
    const other = (
      await rows<{ id: string }>(
        alice,
        "insert into public.doc_pages (workspace_id, design_system_id, title, slug) values ($1, $2, 'Other', 'other') returning id",
        [ws, ds],
      )
    )[0]!.id;
    const [foreign] = await rows<{ id: string }>(
      "service_role",
      "insert into public.doc_blocks (workspace_id, page_id, type, content) values ($1, $2, 'divider', '{}') returning id",
      [ws, other],
    );
    await expect(
      save(alice, version, [{ id: foreign!.id, type: "divider", content: {} }]),
    ).rejects.toThrow(/does not belong/);
  });

  it("does not let another workspace save", async () => {
    await expect(save(bob, version, [])).rejects.toThrow();
  });
});

describe("publish_documentation", () => {
  const publish = (actor: Parameters<Ctx["as"]>[0], slug: string, content = { pages: [] }) =>
    rows<{ id: string }>(
      actor,
      "select public.publish_documentation($1, $2, 'minimal', $3) as id",
      [ds, slug, JSON.stringify(content)],
    );

  it("is for owners and admins only", async () => {
    await expect(publish(eddie, "docs")).rejects.toThrow();
    await expect(publish(vera, "docs")).rejects.toThrow();
    await expect(publish(bob, "docs")).rejects.toThrow();
    expect(await rows("service_role", "select 1 from public.publications")).toEqual([]);
  });

  it("publishes, and a second publication retires the first", async () => {
    await publish(alice, "docs");
    await publish(alice, "docs");
    const list = await rows<{ version: number; status: string }>(
      "service_role",
      "select version, status from public.publications order by version",
    );
    expect(list).toEqual([
      { version: 1, status: "unpublished" },
      { version: 2, status: "published" },
    ]);
  });

  it("gives an address to one design system at a time", async () => {
    const other = (
      await rows<{ id: string }>(
        alice,
        "insert into public.design_systems (workspace_id, name, slug) values ($1, 'Second', 'second') returning id",
        [ws],
      )
    )[0]!.id;
    await expect(
      rows(alice, "select public.publish_documentation($1, 'docs', 'minimal', '{}')", [other]),
    ).rejects.toThrow(/duplicate key/);
  });

  it("keeps public data away from anonymous database access", async () => {
    await expect(rows("anon", "select 1 from public.publications")).rejects.toThrow(
      /permission denied/,
    );
  });

  it("can be unpublished by an admin but not an editor", async () => {
    const sql =
      "update public.publications set status = 'unpublished' where design_system_id = $1 and status = 'published' returning id";
    expect(await rows(eddie, sql, [ds])).toEqual([]);
    expect(await rows(alice, sql, [ds])).toHaveLength(1);
  });
});
