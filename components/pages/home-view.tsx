import type { ExamSession } from "@prisma/client";
import { HomeExperience } from "@/components/home-experience";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dictionaryFor, type Locale } from "@/lib/i18n";
import { getHomeInitialData } from "@/lib/results";

export function parseSession(value: string | undefined): ExamSession | undefined {
  return value === "NORMAL" || value === "COMPLEMENTAIRE" ? value : undefined;
}

/**
 * Homepage body, prerendered per locale (and per explicitly requested edition).
 * A database failure throws on purpose: during a background regeneration the CDN
 * keeps serving the last good page instead of caching an empty one.
 */
export async function HomeView({ locale, year, session }: { locale: Locale; year?: number; session?: ExamSession }) {
  const dict = dictionaryFor(locale);
  const initial = await getHomeInitialData(year, session);

  return <>
    <SiteHeader dict={dict} locale={locale} />
    <main>
      <HomeExperience
        dict={dict}
        locale={locale}
        initialMeta={{ year: initial.year, session: initial.session, labelAr: initial.labelAr, labelFr: initial.labelFr, notices: initial.notices, years: initial.years, options: initial.options }}
        initialRankings={initial.rankings}
      />
    </main>
    <SiteFooter dict={dict} />
  </>;
}
