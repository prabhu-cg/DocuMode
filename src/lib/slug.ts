export function slugify(name: string, fallback: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 50)
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

export function withSuffix(slug: string): string {
  return `${slug}-${crypto.randomUUID().slice(0, 6)}`;
}
