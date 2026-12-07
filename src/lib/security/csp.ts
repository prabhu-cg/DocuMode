export function buildContentSecurityPolicy(options: {
  nonce: string;
  isDev: boolean;
  supabaseUrl?: string | undefined;
}): string {
  const { nonce, isDev, supabaseUrl } = options;
  const connect = ["'self'"];
  if (supabaseUrl && URL.canParse(supabaseUrl)) {
    const { origin } = new URL(supabaseUrl);
    connect.push(origin, origin.replace(/^http/, "ws"));
  }
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // Inline styles are needed by React style props and Radix positioning.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src ${connect.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}
