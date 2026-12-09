import { LANGUAGE_COOKIE } from "./constants";
import type { Locale } from "./i18n";

/**
 * Public pages are rendered once per (locale, URL) and served from Vercel's CDN.
 *
 * Visitors keep the exact URLs they always had (`/`, `/about`, `/schools/X?year=…`):
 * the rewrites below run in Vercel's edge routing layer (no function invocation) and
 * map each public URL onto a statically cacheable internal route under
 * `/localized/[locale]/…`, picking the locale from the language cookie and moving
 * the few query parameters that change the rendered page into path segments.
 * Anything not listed here (e.g. `?number=` on the homepage, `?stream=` on the
 * rankings) is read client-side and never fragments the cache.
 */
export const LOCALIZED_ROOT = "/localized";

/** Path-segment stand-in for a query parameter that was not supplied. */
export const MISSING = "-";

type Has = { type: "cookie" | "query"; key: string; value?: string };
export type Rewrite = { source: string; destination: string; has?: Has[] };

const FRENCH: Has = { type: "cookie", key: LANGUAGE_COOKIE, value: "fr" };

/** Every subset of `keys`, largest first, so the most specific rewrite always wins. */
function subsetsLargestFirst<T>(keys: readonly T[]): T[][] {
  const all: T[][] = [];
  for (let mask = (1 << keys.length) - 1; mask >= 0; mask -= 1) all.push(keys.filter((_, index) => mask & (1 << index)));
  return all.sort((a, b) => b.length - a.length);
}

/** French (cookie-matched) rule first, Arabic (default, unconditional) second. */
function perLocale(source: string, has: Has[], destination: (locale: Locale) => string): Rewrite[] {
  return [
    { source, has: [...has, FRENCH], destination: destination("fr") },
    { source, ...(has.length ? { has } : {}), destination: destination("ar") }
  ];
}

function withQuery<K extends string>(source: string, keys: readonly K[], destination: (locale: Locale, slot: (key: K) => string, present: K[]) => string): Rewrite[] {
  return subsetsLargestFirst(keys).flatMap((present) => {
    const has: Has[] = present.map((key) => ({ type: "query", key, value: `(?<${key}>.+)` }));
    const slot = (key: K) => (present.includes(key) ? `:${key}` : MISSING);
    return perLocale(source, has, (locale) => destination(locale, slot, present));
  });
}

export function buildPublicRewrites() {
  const beforeFiles: Rewrite[] = [
    ...withQuery("/", ["year", "session"] as const, (locale, slot, present) =>
      present.length ? `${LOCALIZED_ROOT}/${locale}/e/${slot("year")}/${slot("session")}` : `${LOCALIZED_ROOT}/${locale}`),
    ...perLocale("/about", [], (locale) => `${LOCALIZED_ROOT}/${locale}/about`),
    ...(["schools", "centers"] as const).flatMap((kind) =>
      withQuery(`/${kind}/:name`, ["year", "session", "wilaya", "series"] as const, (locale, slot) =>
        `${LOCALIZED_ROOT}/${locale}/${kind}/:name/${slot("year")}/${slot("session")}/${slot("wilaya")}/${slot("series")}`))
  ];
  // Unknown URLs still get the localized 404 page, rendered inside the site layout.
  const fallback: Rewrite[] = perLocale("/:path((?!_next/|api/).*)", [], (locale) => `${LOCALIZED_ROOT}/${locale}/:path`);
  return { beforeFiles, afterFiles: [] as Rewrite[], fallback };
}

/**
 * Route params arrive percent-encoded (sometimes twice, depending on how the
 * rewrite re-encoded a query value into a path segment). Decode until stable.
 */
export function decodeSegment(value: string): string {
  let current = value;
  for (let attempt = 0; attempt < 2 && /%[0-9A-Fa-f]{2}/.test(current); attempt += 1) {
    try { current = decodeURIComponent(current); } catch { break; }
  }
  return current;
}

/** A path slot back to the optional value it stands for. */
export function optionalSegment(value: string): string | undefined {
  const decoded = decodeSegment(value);
  return decoded === MISSING || decoded === "" ? undefined : decoded;
}

export function isLocale(value: string): value is Locale {
  return value === "ar" || value === "fr";
}
