import type { Metadata, Viewport } from "next";
import "@/app/globals.css";
import { RootDocument } from "@/components/root-document";
import { getLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: { default: "Mth_Bac — Administration", template: "%s — Mth_Bac" },
  robots: { index: false, follow: false }
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f5f7f6" }, { media: "(prefers-color-scheme: dark)", color: "#101613" }] };

/** Root layout of the admin area: always rendered per request, in the language chosen by the cookie. */
export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale={await getLocale()}>{children}</RootDocument>;
}
