import { notFound, redirect } from "next/navigation";
import { HomeView, parseSession } from "@/components/pages/home-view";
import { isLocale, optionalSegment } from "@/lib/public-routes";
import { isPublishedEdition } from "@/lib/results";

/** Homepage for an explicitly requested edition (`/?year=…&session=…`), one cached page per edition. */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export default async function EditionHomePage({ params }: { params: Promise<{ locale: string; year: string; session: string }> }) {
  const { locale, year, session } = await params;
  if (!isLocale(locale)) notFound();
  const yearValue = optionalSegment(year);
  const sessionValue = optionalSegment(session);
  const requestedYear = yearValue && /^\d{4}$/.test(yearValue) ? Number(yearValue) : undefined;
  const requestedSession = parseSession(sessionValue);
  // Unknown or malformed editions (old or hand-edited links) land on the default homepage,
  // checked against the cached editions list so made-up values never reach the database.
  if ((yearValue && requestedYear === undefined) || (sessionValue && !requestedSession) || !(await isPublishedEdition(requestedYear, requestedSession))) redirect("/");
  return <HomeView locale={locale} year={requestedYear} session={requestedSession} />;
}
