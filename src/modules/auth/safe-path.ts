/** Accepts only a path on this site, so "next" parameters cannot become open redirects. */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/workspaces",
): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  // Browsers treat backslashes as slashes and strip control characters.
  if (/[\\\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
