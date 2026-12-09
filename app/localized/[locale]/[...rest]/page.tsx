import { notFound } from "next/navigation";

/** Any URL the site does not serve lands here (via the fallback rewrite) and gets the localized 404 page. */
export const dynamic = "force-dynamic";

export default function UnknownPage() {
  notFound();
}
