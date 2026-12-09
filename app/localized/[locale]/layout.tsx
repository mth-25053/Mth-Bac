import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "@/app/globals.css";
import { RootDocument } from "@/components/root-document";
import { VisitorTracker } from "@/components/visitor-tracker";
import { isLocale } from "@/lib/public-routes";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const description = "Plateforme bilingue de consultation des résultats du baccalauréat mauritanien : recherchez votre résultat par numéro de candidat, instantanément et en toute confidentialité.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Mth_Bac — Résultats du Baccalauréat", template: "%s — Mth_Bac" },
  description,
  keywords: ["Mth_Bac", "baccalauréat mauritanien", "résultats BAC Mauritanie", "بكالوريا موريتانيا", "نتائج البكالوريا", "BAC Mauritanie"],
  applicationName: "Mth_Bac",
  category: "education",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Mth_Bac",
    locale: "ar_MR",
    alternateLocale: "fr_MR",
    title: "Mth_Bac — Résultats du Baccalauréat",
    description
  },
  twitter: {
    card: "summary",
    title: "Mth_Bac — Résultats du Baccalauréat",
    description
  }
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f5f7f6" }, { media: "(prefers-color-scheme: dark)", color: "#101613" }] };

const structuredData = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Mth_Bac",
  url: siteUrl,
  description,
  inLanguage: ["ar", "fr"],
  publisher: { "@type": "Organization", name: "Mth_Bac" }
});

export function generateStaticParams() {
  return [{ locale: "ar" }, { locale: "fr" }];
}

export default async function PublicRootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <RootDocument locale={locale} head={<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />}>
      {children}
      <VisitorTracker />
    </RootDocument>
  );
}
