import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { parseSession } from "@/components/pages/home-view";
import { RosterPage } from "@/components/rankings/roster-page";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dictionaryFor } from "@/lib/i18n";
import { decodeSegment, isLocale, optionalSegment } from "@/lib/public-routes";
import { getEditionDirectoryCached, getPublishedYearCached, getRosterInitialData, isPublishedEdition } from "@/lib/results";

/** Route params of `/localized/[locale]/{schools|centers}/[name]/[year]/[session]/[wilaya]/[series]`. */
export type RosterParams = { locale: string; name: string; year: string; session: string; wilaya: string; series: string };

export async function rosterMetadata(params: Promise<RosterParams>): Promise<Metadata> {
  const { name } = await params;
  return { title: decodeSegment(name) };
}

/** School or exam-center roster, prerendered on first visit and then served from the CDN. */
export async function RosterView({ kind, params }: { kind: "school" | "center"; params: Promise<RosterParams> }) {
  const raw = await params;
  if (!isLocale(raw.locale)) notFound();
  const locale = raw.locale;
  const dict = dictionaryFor(locale);
  const name = decodeSegment(raw.name);
  const yearValue = optionalSegment(raw.year);
  const sessionValue = optionalSegment(raw.session);
  const year = yearValue && /^\d{4}$/.test(yearValue) ? Number(yearValue) : undefined;
  const session = parseSession(sessionValue);
  const wilaya = optionalSegment(raw.wilaya) ?? "";
  const series = optionalSegment(raw.series) ?? "";

  // Made-up URLs get a 404 before any per-page query: the edition is checked against the
  // cached editions list, then the names against that edition's cached directory.
  if ((yearValue && year === undefined) || (sessionValue && !session) || !(await isPublishedEdition(year, session))) notFound();
  const edition = await getPublishedYearCached(year, session);
  if (edition) {
    const directory = await getEditionDirectoryCached(edition.id);
    const names = kind === "school" ? directory.schools : directory.centers;
    if (!names.includes(name) || (wilaya && !directory.wilayas.includes(wilaya)) || (series && !directory.series.includes(series))) notFound();
  }
  const initial = await getRosterInitialData(kind, name, { year, session, wilaya, series });

  return <>
    <SiteHeader dict={dict} locale={locale} />
    <main>
      {initial ? (
        <RosterPage
          dict={dict}
          kind={kind}
          name={name}
          wilaya={wilaya}
          series={series}
          year={initial.year}
          session={initial.session}
          yearLabel={(locale === "ar" ? initial.labelAr : initial.labelFr) || null}
          initialCandidates={initial.candidates}
          initialPageCount={initial.pageCount}
          initialStatistics={initial.statistics}
        />
      ) : (
        <section className="shell py-16 text-center">
          <p className="muted">{dict.serviceUnavailable}</p>
          <Link href="/#rankings" className="button secondary mt-6 inline-flex">{dict.backToRankings}</Link>
        </section>
      )}
    </main>
    <SiteFooter dict={dict} />
  </>;
}
