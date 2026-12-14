/**
 * The colour theme is remembered in a cookie, not local storage, so the server can put the right
 * class on <html> in the first response: no flash of the wrong theme, and no inline script (which
 * the nonce-based CSP would otherwise need). It is a preference, never read for access control.
 */
export const THEME_COOKIE = "documode-theme";
export type Theme = "light" | "dark";
export const parseTheme = (value: string | undefined): Theme =>
  value === "dark" ? "dark" : "light";
