import { notFound } from "next/navigation";
import { HomeView, parseSession } from "@/components/pages/home-view";
import { isLocale, optionalSegment } from "@/lib/public-routes";

/** Homepage for an explicitly requested edition (`/?year=…&session=…`), one cached page per edition. */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export default async function EditionHomePage({ params }: { params: Promise<{ locale: string; year: string; session: string }> }) {
  const { locale, year, session } = await params;
  if (!isLocale(locale)) notFound();
  const yearValue = optionalSegment(year);
  return <HomeView locale={locale} year={yearValue && /^\d+$/.test(yearValue) ? Number(yearValue) : undefined} session={parseSession(optionalSegment(session))} />;
}
