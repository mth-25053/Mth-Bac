import { Manrope, Noto_Kufi_Arabic } from "next/font/google";
import { Toaster } from "sonner";
import type { Locale } from "@/lib/i18n";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-latin", display: "swap" });
const notoKufiArabic = Noto_Kufi_Arabic({ subsets: ["arabic"], variable: "--font-arabic", display: "swap", weight: ["400", "500", "700", "800"] });

/** Applies the saved (or OS) colour scheme before first paint, so there is never a light/dark flash. */
const themeBootstrap = `(()=>{try{const t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')}catch{}})()`;

/**
 * The <html>/<body> shell shared by the app's two root layouts: the public site
 * (prerendered per locale, served from the CDN) and the admin area (always dynamic).
 */
export function RootDocument({ locale, head, children }: { locale: Locale; head?: React.ReactNode; children: React.ReactNode }) {
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={`${manrope.variable} ${notoKufiArabic.variable}`} suppressHydrationWarning>
      {/* Rendered only by the two app/ root layouts, where a plain <head> is the App Router convention. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
        {head}
      </head>
      <body>{children}<Toaster position={locale === "ar" ? "bottom-left" : "bottom-right"} richColors /></body>
    </html>
  );
}
