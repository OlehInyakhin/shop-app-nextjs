import { handleShopifyRoutes } from "@shopify/hydrogen";
import { NextResponse, type NextRequest } from "next/server";

import { cartHandlers } from "@/lib/cart-handlers";
import { predictiveSearchHandlers } from "@/lib/predictive-search-handlers";
import { applyProxyResponseHeaders } from "@/lib/proxy-response-headers";
import { routeTemplates } from "@/lib/route-templates";
import { createRequestStorefrontClient } from "@/lib/storefront-client";

/**
 * Hydrogen-owned routes (`/api/cart`, `/api/predictive-search`, `/api/{version}/graphql.json`,
 * `/checkout`, cart permalinks, `/admin`, `/graphiql` in dev) short-circuit
 * here before Next routing. Storefront URL redirects run in `not-found.tsx`.
 */
export async function proxy(request: NextRequest) {
  const storefrontClient = createRequestStorefrontClient(request);
  const { requestContext } = storefrontClient;

  const shopifyRoute = handleShopifyRoutes({
    request,
    requestContext,
    storefrontClient,
    routeTemplates,
    handlers: [cartHandlers, predictiveSearchHandlers],
  });
  if (shopifyRoute) return shopifyRoute;

  // Forward the original URL (`x-storefront-url`) for locale resolution and
  // not-found redirects.
  const response = NextResponse.next({
    request: { headers: requestContext.getForwardedRequestHeaders() },
  });
  // Every page shows the cart, and /cart renders it on the server.
  requestContext.markResponseAsPersonalized("cart");
  applyProxyResponseHeaders(requestContext, response.headers);
  return response;
}

export const config = {
  // robots.txt and sitemap.xml must stay publicly cacheable, so the proxy
  // (which marks responses personalized) skips them. `_vercel` serves Vercel's
  // analytics.
  matcher: [
    "/((?!_vercel|_next/static|_next/image|_next/data|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
