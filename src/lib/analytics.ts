import { AnalyticsEvent, type StorefrontAnalytics } from "@shopify/hydrogen";

export { AnalyticsEvent };

/**
 * The analytics bus that `ShopifyScripts` creates with an inline script, so it
 * exists before any effect runs. It holds events back until consent allows
 * them (hydrogen-analytics skill). `null` on the server.
 */
export function getAnalytics(): StorefrontAnalytics | null {
  if (typeof window === "undefined") return null;
  return window.Shopify?.analytics ?? null;
}
