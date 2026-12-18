import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PROFILE } from "@/lib/projects";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://matt-project-hub.vercel.app";
const description =
  "Software engineering student at Fontys in Tilburg. Full-stack web applications in Java and TypeScript, and an x86_64 kernel in Rust and C.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${PROFILE.name}, software engineering student`,
    template: `%s | ${PROFILE.name}`,
  },
  description,
  openGraph: {
    title: PROFILE.name,
    description,
    url: siteUrl,
    siteName: PROFILE.name,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#121821",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-surface focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
