import type { ShopifyRequestContext } from "@shopify/hydrogen";

/**
 * Applies Hydrogen's response headers to the pass-through response of
 * `proxy.ts`. Next.js drops a route handler's header when the proxy already
 * set it, so the proxy's own `Link` value is restored and the UCP discovery
 * `Link` is left to `ShopifyScripts`.
 */
export function applyProxyResponseHeaders(
  requestContext: Pick<ShopifyRequestContext, "applyResponseHeaders">,
  headers: Headers,
): void {
  const link = headers.get("link");
  requestContext.applyResponseHeaders(headers);
  if (link === null) headers.delete("link");
  else headers.set("link", link);
}
