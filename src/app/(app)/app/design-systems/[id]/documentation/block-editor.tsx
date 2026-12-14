"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { BasisBadge } from "@/components/docs/basis-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  blankBlock,
  BLOCK_LABELS,
  BLOCK_TYPES,
  CALLOUT_TONES,
  DocBlock,
  TOKEN_TYPES,
  type DocBlockType,
  type StoredBlock,
} from "@/modules/editing";
import { prepareImageUploadAction, registerImageAction, savePageAction } from "./actions";

interface Item {
  key: string;
  id?: string;
  type: DocBlockType;
  content: Record<string, unknown>;
  basis: StoredBlock["basis"];
  origin: StoredBlock["origin"];
  edited: boolean;
}

export interface EditorProps {
  designSystemId: string;
  pageId: string;
  version: string;
  blocks: StoredBlock[];
  components: { id: string; name: string }[];
  tokens: { id: string; label: string }[];
  images: { id: string; name: string }[];
}

const TYPE_LABEL: Record<string, string> = {
  color: "Colour",
  typography: "Typography",
  spacing: "Spacing",
  dimension: "Dimension",
  effect: "Effect",
  number: "Number",
  string: "Text",
  boolean: "Boolean",
  unsupported: "Not supported",
};

function fromStored(blocks: StoredBlock[]): Item[] {
  return blocks.map((b) => ({
    key: b.id,
    id: b.id,
    type: b.type,
    content: (b.content ?? {}) as Record<string, unknown>,
    basis: b.basis,
    origin: b.origin,
    edited: b.editedAt !== null,
  }));
}

const snapshotOf = (items: Item[]) =>
  JSON.stringify(items.map((i) => [i.id ?? null, i.type, i.content]));

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-label text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function BlockEditor(props: EditorProps) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>(() => fromStored(props.blocks));
  const [version, setVersion] = useState(props.version);
  const [saved, setSaved] = useState(() => snapshotOf(fromStored(props.blocks)));
  const [images, setImages] = useState(props.images);
  const [newType, setNewType] = useState<DocBlockType>("paragraph");
  const [problems, setProblems] = useState<string[]>([]);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const counter = useRef(0);
  const dirty = useMemo(() => snapshotOf(items) !== saved, [items, saved]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (key: string, content: Record<string, unknown>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, content } : i)));
  const move = (index: number, by: -1 | 1) =>
    setItems((list) => {
      const next = [...list];
      const target = index + by;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });

  function add() {
    counter.current += 1;
    const blank = blankBlock(newType);
    setItems((list) => [
      ...list,
      {
        key: `new-${counter.current}`,
        type: blank.type,
        content: blank.content as Record<string, unknown>,
        basis: "authored",
        origin: "manual",
        edited: false,
      },
    ]);
  }

  function save() {
    const found: string[] = [];
    items.forEach((item, index) => {
      const parsed = DocBlock.safeParse({ type: item.type, content: item.content });
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        const field = issue?.path.filter((p) => p !== "content").join(".") ?? "";
        found.push(
          `Block ${index + 1} (${BLOCK_LABELS[item.type]}): ${field ? `check “${field}”` : "check the fields"}. ${issue?.message ?? ""}`.trim(),
        );
      }
    });
    setProblems(found);
    if (found.length > 0)
      return setStatus({ kind: "error", text: "Fix the highlighted blocks, then save again." });

    start(async () => {
      setStatus(null);
      const result = await savePageAction(
        props.designSystemId,
        props.pageId,
        version,
        items.map((i) => ({ ...(i.id ? { id: i.id } : {}), type: i.type, content: i.content })),
      );
      if ("error" in result) return setStatus({ kind: "error", text: result.error });
      setVersion(result.data.version);
      setSaved(snapshotOf(items));
      setStatus({ kind: "ok", text: "Saved" });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div aria-live="polite" className="flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={!dirty || pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        {dirty && !pending && <span className="text-muted-foreground">Unsaved changes</span>}
        {status && (
          <span
            role={status.kind === "error" ? "alert" : "status"}
            className={status.kind === "error" ? "text-destructive" : "text-success"}
          >
            {status.text}
          </span>
        )}
      </div>
      {problems.length > 0 && (
        <ul
          role="alert"
          className="list-disc rounded-menu border border-destructive/40 bg-destructive-soft p-3 pl-7 text-destructive"
        >
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      {items.length === 0 && (
        <p className="rounded-card border border-dashed border-border-strong p-6 text-muted-foreground">
          This page has no blocks yet. Add one below.
        </p>
      )}

      <ol className="flex flex-col gap-3">
        {items.map((item, index) => (
          <li key={item.key}>
            <section
              aria-label={`Block ${index + 1}: ${BLOCK_LABELS[item.type]}`}
              className="rounded-card border bg-card"
            >
              <header className="flex flex-wrap items-center gap-2 border-b bg-surface px-3 py-2">
                <span className="font-semibold">{BLOCK_LABELS[item.type]}</span>
                <BasisBadge
                  basis={item.basis}
                  edited={
                    item.edited ||
                    (item.id !== undefined &&
                      snapshotOf([item]) !==
                        snapshotOf(fromStored(props.blocks.filter((b) => b.id === item.id))))
                  }
                />
                <span className="ml-auto flex gap-1">
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={`Move block ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={`Move block ${index + 1} down`}
                    disabled={index === items.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </Button>
                  <Button
                    size="xs"
                    variant="destructive"
                    aria-label={`Delete block ${index + 1}`}
                    onClick={() => setItems((list) => list.filter((i) => i.key !== item.key))}
                  >
                    Delete
                  </Button>
                </span>
              </header>
              <div className="flex flex-col gap-3 p-3">
                <BlockFields
                  item={item}
                  index={index}
                  props={{ ...props, images }}
                  onChange={(content) => update(item.key, content)}
                  onImage={(image) => setImages((list) => [...list, image])}
                />
                {item.origin === "generated" && !item.edited && (
                  <p className="text-label font-normal text-muted-foreground">
                    Generated block. Editing it keeps your wording when documentation is
                    regenerated.
                  </p>
                )}
              </div>
            </section>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-end gap-3 rounded-card border border-dashed border-border-strong p-4">
        <Field label="Add a block">
          <Select value={newType} onChange={(e) => setNewType(e.target.value as DocBlockType)}>
            {BLOCK_TYPES.map((t) => (
              <option key={t} value={t}>
                {BLOCK_LABELS[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Button variant="outline" onClick={add}>
          Add block
        </Button>
      </div>
    </div>
  );
}

function BlockFields({
  item,
  index,
  props,
  onChange,
  onImage,
}: {
  item: Item;
  index: number;
  props: EditorProps;
  onChange: (content: Record<string, unknown>) => void;
  onImage: (image: { id: string; name: string }) => void;
}) {
  const c = item.content;
  const str = (k: string) => (typeof c[k] === "string" ? (c[k] as string) : "");
  const set = (k: string, v: unknown) => {
    const next = { ...c, [k]: v };
    // An empty optional field is absent, not an empty string.
    if (v === "" && ["caption", "title", "description"].includes(k)) delete next[k];
    onChange(next);
  };
  const id = (name: string) => `b${index}-${name}`;

  switch (item.type) {
    case "heading":
      return (
        <div className="flex flex-wrap gap-3">
          <Field label="Level">
            <Select
              value={String(c.level ?? 2)}
              onChange={(e) => set("level", Number(e.target.value))}
            >
              <option value="2">Heading</option>
              <option value="3">Subheading</option>
            </Select>
          </Field>
          <div className="min-w-0 flex-1 basis-60">
            <Field label="Text">
              <Input
                value={str("text")}
                maxLength={500}
                onChange={(e) => set("text", e.target.value)}
              />
            </Field>
          </div>
        </div>
      );
    case "paragraph":
      return (
        <Field label="Text">
          <Textarea
            rows={5}
            value={str("text")}
            maxLength={20000}
            onChange={(e) => set("text", e.target.value)}
          />
        </Field>
      );
    case "image":
      return <ImageFields c={c} set={set} props={props} onImage={onImage} />;
    case "component-preview":
    case "properties-table":
      return (
        <div className="flex flex-col gap-3">
          <Field label="Component">
            <Select value={str("componentId")} onChange={(e) => set("componentId", e.target.value)}>
              <option value="">Choose a component…</option>
              {props.components.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name}
                </option>
              ))}
            </Select>
          </Field>
          {props.components.length === 0 && (
            <p className="text-muted-foreground">Import components first.</p>
          )}
          {item.type === "component-preview" && (
            <Field label="Caption (optional)">
              <Input
                value={str("caption")}
                maxLength={300}
                onChange={(e) => set("caption", e.target.value)}
              />
            </Field>
          )}
          <p className="text-label font-normal text-muted-foreground">
            Shows live data from the import, so it stays current when you import again.
          </p>
        </div>
      );
    case "code":
      return (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <Field label="Language">
              <Input
                value={str("language")}
                maxLength={30}
                onChange={(e) => set("language", e.target.value)}
              />
            </Field>
            <div className="min-w-0 flex-1 basis-60">
              <Field label="Caption (optional)">
                <Input
                  value={str("caption")}
                  maxLength={300}
                  onChange={(e) => set("caption", e.target.value)}
                />
              </Field>
            </div>
          </div>
          <Field label="Code">
            <Textarea
              rows={7}
              className="font-mono"
              spellCheck={false}
              value={str("code")}
              maxLength={20000}
              onChange={(e) => set("code", e.target.value)}
            />
          </Field>
        </div>
      );
    case "token-reference": {
      const mode = str("mode") || "type";
      const ids = Array.isArray(c.tokenIds) ? (c.tokenIds as string[]) : [];
      return (
        <div className="flex flex-col gap-3">
          <Field label="Show">
            <Select
              value={mode}
              onChange={(e) => {
                const m = e.target.value;
                onChange(
                  m === "all"
                    ? { mode: "all" }
                    : m === "type"
                      ? { mode: "type", tokenType: "color" }
                      : { mode: "ids", tokenIds: [] },
                );
              }}
            >
              <option value="all">Every token</option>
              <option value="type">All tokens of one kind</option>
              <option value="ids">Chosen tokens</option>
            </Select>
          </Field>
          {mode === "type" && (
            <Field label="Kind">
              <Select value={str("tokenType")} onChange={(e) => set("tokenType", e.target.value)}>
                {TOKEN_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {mode === "ids" && (
            <fieldset className="max-h-56 overflow-y-auto rounded-menu border p-3">
              <legend className="px-1 text-label text-muted-foreground">Tokens</legend>
              {props.tokens.length === 0 && (
                <p className="text-muted-foreground">No tokens imported yet.</p>
              )}
              {props.tokens.map((t) => (
                <label key={t.id} className="flex items-center gap-2 py-0.5">
                  <input
                    type="checkbox"
                    checked={ids.includes(t.id)}
                    onChange={(e) =>
                      onChange({
                        mode: "ids",
                        tokenIds: e.target.checked ? [...ids, t.id] : ids.filter((x) => x !== t.id),
                      })
                    }
                  />
                  {t.label}
                </label>
              ))}
            </fieldset>
          )}
        </div>
      );
    }
    case "do-dont":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Do">
            <Textarea
              rows={4}
              value={str("doText")}
              maxLength={2000}
              onChange={(e) => set("doText", e.target.value)}
            />
          </Field>
          <Field label="Don’t">
            <Textarea
              rows={4}
              value={str("dontText")}
              maxLength={2000}
              onChange={(e) => set("dontText", e.target.value)}
            />
          </Field>
        </div>
      );
    case "callout":
      return (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <Field label="Kind">
              <Select value={str("tone") || "info"} onChange={(e) => set("tone", e.target.value)}>
                {CALLOUT_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t[0]!.toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="min-w-0 flex-1 basis-60">
              <Field label="Title (optional)">
                <Input
                  value={str("title")}
                  maxLength={120}
                  onChange={(e) => set("title", e.target.value)}
                />
              </Field>
            </div>
          </div>
          <Field label="Text">
            <Textarea
              rows={3}
              value={str("text")}
              maxLength={4000}
              onChange={(e) => set("text", e.target.value)}
            />
          </Field>
        </div>
      );
    case "divider":
      return <hr id={id("divider")} className="border-border-strong" />;
    case "link":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Web address (https)">
            <Input
              type="url"
              inputMode="url"
              placeholder="https://"
              value={str("url")}
              maxLength={2000}
              onChange={(e) => set("url", e.target.value)}
            />
          </Field>
          <Field label="Link text">
            <Input
              value={str("label")}
              maxLength={200}
              onChange={(e) => set("label", e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description (optional)">
              <Input
                value={str("description")}
                maxLength={500}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
          </div>
        </div>
      );
  }
}

function ImageFields({
  c,
  set,
  props,
  onImage,
}: {
  c: Record<string, unknown>;
  set: (key: string, value: unknown) => void;
  props: EditorProps;
  onImage: (image: { id: string; name: string }) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const str = (k: string) => (typeof c[k] === "string" ? (c[k] as string) : "");

  function upload(file: File) {
    setError(null);
    start(async () => {
      const prepared = await prepareImageUploadAction(props.designSystemId, file.size, file.type);
      if ("error" in prepared) return setError(prepared.error);
      const { bucket, path, token } = prepared.data;
      const up = await createSupabaseBrowserClient()
        .storage.from(bucket)
        .uploadToSignedUrl(path, token, file, { contentType: file.type });
      if (up.error) return setError("The upload did not complete. Try again.");
      const registered = await registerImageAction(props.designSystemId, path, file.name);
      if ("error" in registered) return setError(registered.error);
      onImage({ id: registered.data.assetId, name: file.name });
      set("assetId", registered.data.assetId);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label="Image">
        <Select value={str("assetId")} onChange={(e) => set("assetId", e.target.value)}>
          <option value="">Choose an uploaded image…</option>
          {props.images.map((img) => (
            <option key={img.id} value={img.id}>
              {img.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Upload a new image (PNG, JPEG or WebP, up to 4 MB)">
        <Input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
      </Field>
      {busy && (
        <p role="status" className="text-muted-foreground">
          Uploading…
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Field label="Alternative text (describe the image for people who cannot see it)">
        <Input value={str("alt")} maxLength={300} onChange={(e) => set("alt", e.target.value)} />
      </Field>
      <Field label="Caption (optional)">
        <Input
          value={str("caption")}
          maxLength={300}
          onChange={(e) => set("caption", e.target.value)}
        />
      </Field>
    </div>
  );
}
