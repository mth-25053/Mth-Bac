import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import type { getPathMatch as GetPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import type { matchHas as MatchHas, prepareDestination as PrepareDestination } from "next/dist/shared/lib/router/utils/prepare-destination";
import { buildPublicRewrites, decodeSegment, optionalSegment, type Rewrite } from "@/lib/public-routes";

// Next.js's own rewrite matching (loaded as CommonJS), so URLs resolve exactly as the router resolves them.
const require = createRequire(import.meta.url);
const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match") as { getPathMatch: typeof GetPathMatch };
const { matchHas, prepareDestination } = require("next/dist/shared/lib/router/utils/prepare-destination") as { matchHas: typeof MatchHas; prepareDestination: typeof PrepareDestination };

const { beforeFiles, fallback } = buildPublicRewrites();

/** Resolves a public URL to its internal route, first matching rule wins (as in Next.js). */
function resolve(url: string, cookie = "", rules: Rewrite[] = beforeFiles): string | null {
  const parsed = new URL(url, "http://localhost");
  const query = Object.fromEntries(parsed.searchParams);
  const req = { headers: { cookie } } as unknown as Parameters<typeof MatchHas>[0];
  for (const rule of rules) {
    const params = getPathMatch(rule.source, { removeUnnamedParams: true, strict: true })(parsed.pathname);
    if (!params) continue;
    const hasParams = matchHas(req, query, rule.has as Parameters<typeof MatchHas>[2]);
    if (!hasParams) continue;
    const { parsedDestination } = prepareDestination({ appendParamsToQuery: false, destination: rule.destination, params: { ...params, ...hasParams }, query });
    return parsedDestination.pathname ?? null;
  }
  return null;
}

describe("public rewrites", () => {
  it("serves the homepage per locale, French only when the cookie says so", () => {
    expect(resolve("/")).toBe("/localized/ar");
    expect(resolve("/", "moribac_language=ar")).toBe("/localized/ar");
    expect(resolve("/", "moribac_language=fr")).toBe("/localized/fr");
    expect(resolve("/", "moribac_language=french")).toBe("/localized/ar");
  });

  it("moves the edition query into the path, and ignores client-only parameters", () => {
    expect(resolve("/?year=2025&session=NORMAL", "moribac_language=fr")).toBe("/localized/fr/e/2025/NORMAL");
    expect(resolve("/?year=2025")).toBe("/localized/ar/e/2025/-");
    expect(resolve("/?session=COMPLEMENTAIRE")).toBe("/localized/ar/e/-/COMPLEMENTAIRE");
    expect(resolve("/?number=00123")).toBe("/localized/ar");
    expect(resolve("/?year=")).toBe("/localized/ar");
  });

  it("maps school and center pages with any combination of filters", () => {
    const name = encodeURIComponent("Lycée J. F. Atar");
    expect(resolve(`/centers/${name}?year=2026&session=NORMAL&wilaya=Adrar&series=LM`)).toBe(`/localized/ar/centers/${name}/2026/NORMAL/Adrar/LM`);
    expect(resolve(`/schools/${name}`, "moribac_language=fr")).toBe(`/localized/fr/schools/${name}/-/-/-/-`);
    expect(resolve(`/schools/${name}?series=LM&year=2026`)).toBe(`/localized/ar/schools/${name}/2026/-/-/LM`);
    expect(resolve(`/schools/${name}?year=2026&wilaya=&series=LM`)).toBe(`/localized/ar/schools/${name}/2026/-/-/LM`);
  });

  it("keeps accented filter values decodable", () => {
    const destination = resolve(`/schools/x?wilaya=${encodeURIComponent("Nouakchott Ouest")}&series=${encodeURIComponent("الآداب")}`);
    const [, , , , , , , wilaya, series] = destination!.split("/");
    expect(optionalSegment(wilaya)).toBe("Nouakchott Ouest");
    expect(optionalSegment(series)).toBe("الآداب");
  });

  it("serves /about per locale and sends unknown pages to the localized 404", () => {
    expect(resolve("/about", "moribac_language=fr")).toBe("/localized/fr/about");
    expect(resolve("/does/not/exist")).toBeNull();
    expect(resolve("/does/not/exist", "moribac_language=fr", fallback)).toBe("/localized/fr/does/not/exist");
    expect(resolve("/_next/static/chunks/old.js", "", fallback)).toBeNull();
    expect(resolve("/api/unknown", "", fallback)).toBeNull();
  });

  it("never touches the admin area or the API", () => {
    for (const path of ["/admin", "/admin/login", "/api/public/meta", "/robots.txt"]) expect(resolve(path)).toBeNull();
  });
});

describe("route segment decoding", () => {
  it("decodes single and double encoding, and maps the placeholder to undefined", () => {
    expect(decodeSegment("(CL)%20Aoujeft")).toBe("(CL) Aoujeft");
    expect(decodeSegment(encodeURIComponent(encodeURIComponent("Lycée")))).toBe("Lycée");
    expect(decodeSegment("100%")).toBe("100%");
    expect(optionalSegment("-")).toBeUndefined();
    expect(optionalSegment("2026")).toBe("2026");
  });
});
