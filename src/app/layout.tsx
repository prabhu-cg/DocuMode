import type { Metadata } from "next";
import { DM_Mono, DM_Sans, Newsreader } from "next/font/google";
import { connection } from "next/server";
import { siteUrl } from "@/lib/seo";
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
  // No approved logo yet. An empty icon avoids a failing favicon request without inventing a mark.
  icons: { icon: "data:," },
  // Private by default; public pages opt in through pageMetadata().
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The CSP nonce is per request, so every page must render dynamically (see src/proxy.ts).
  await connection();
  return (
    <html lang="en" className={`${dmSans.variable} ${newsreader.variable} ${dmMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
