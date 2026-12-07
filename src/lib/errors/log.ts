const SENSITIVE_KEY = /(authorization|cookie|password|secret|token|api[-_]?key|credential)/i;

/** Removes values under sensitive keys before anything reaches the logs. */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[truncated]";
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        SENSITIVE_KEY.test(key) ? "[redacted]" : redact(item, depth + 1),
      ]),
    );
  }
  return value;
}

export function logError(event: string, context: Record<string, unknown> = {}): void {
  console.error(JSON.stringify({ level: "error", event, ...(redact(context) as object) }));
}
