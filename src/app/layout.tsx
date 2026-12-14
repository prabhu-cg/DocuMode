import type { Metadata } from "next";
import { DM_Mono, DM_Sans, Newsreader } from "next/font/google";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { siteUrl } from "@/lib/seo";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const newsreader = Newsreader({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-newsreader",
  display: "swap",
});
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "DocuMode", template: "%s · DocuMode" },
  description: "Design-system documentation, generated from your source files.",
  // The favicon is src/app/icon.svg (Next.js file convention), the same file as the logo.
  // Private by default; public pages opt in through pageMetadata().
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The CSP nonce is per request, so every page must render dynamically (see src/proxy.ts).
  await connection();
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${newsreader.variable} ${dmMono.variable}${theme === "dark" ? " dark" : ""}`}
    >
      <body>{children}</body>
    </html>
  );
}
