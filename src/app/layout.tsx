import type { Metadata } from "next";
import { DM_Mono, DM_Sans, Newsreader } from "next/font/google";
import { connection } from "next/server";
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
  title: { default: "DocuMode", template: "%s · DocuMode" },
  description: "Design-system documentation, generated from your source files.",
  // Remove when there is something public to index.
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
