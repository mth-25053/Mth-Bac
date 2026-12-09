import { revalidatePath, revalidateTag } from "next/cache";

/** Cache tags of every database read that feeds a public page (see lib/results.ts). */
export const PUBLIC_DATA_TAGS = ["published-year", "filter-options", "site-notice"] as const;

/**
 * Call after any admin change visible on the public site (import, publish/hide/default,
 * edition label, deletion, homepage notice). Expires the tagged data immediately and
 * marks every prerendered public page for regeneration, so the next visitor already
 * sees the change - exactly as before public pages were served from the CDN.
 */
export function revalidatePublicContent() {
  for (const tag of PUBLIC_DATA_TAGS) revalidateTag(tag, { expire: 0 });
  revalidatePath("/localized/[locale]", "layout");
}
