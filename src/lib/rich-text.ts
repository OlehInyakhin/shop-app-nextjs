import "server-only";

import { getStorefrontEnv } from "@/lib/env";

/**
 * Merchant-authored HTML (pages, policies) prepared for our layout:
 * - scripts, styles and meta tags are dropped: they target the Online Store
 *   theme, and scripts would run on a full load but not on a navigation;
 * - `h1` becomes `h2`, because the page title is the only `h1`;
 * - links to the store's own domain become local.
 */
export function toRichText(html: string): string {
  const storeOrigin = `https://${getStorefrontEnv().storeDomain}`;
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(?:link|meta)\b[^>]*>/gi, "")
    .replace(/<(\/?)h1\b/gi, "<$1h2")
    .replaceAll(`href="${storeOrigin}/`, 'href="/')
    .replaceAll(`href="${storeOrigin}"`, 'href="/"')
    .trim();
}
