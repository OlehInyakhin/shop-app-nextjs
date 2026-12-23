import {
  createShopifyRequestContext,
  createStorefrontClient,
  type ShopifyLocale,
} from "@shopify/hydrogen";

import { getBuyerIp } from "@/lib/buyer-ip";
import { getStorefrontEnv } from "@/lib/env";
import { i18n } from "@/lib/i18n";

/**
 * Storefront client factories. Not `server-only` because `proxy.ts` imports
 * it; never import it from client components.
 */

type StorefrontRequest = Pick<Request, "headers"> &
  Partial<Pick<Request, "method" | "signal" | "url">>;

/** Catalog client: private token without buyer context, shared rate limit. */
export function createStaticStorefrontClient(locale: ShopifyLocale) {
  return createStorefrontClient({
    type: "private_no_buyer_context",
    requestContext: createShopifyRequestContext({
      request: { headers: new Headers() },
      i18n,
      locale,
    }),
    config: getStorefrontEnv(),
  });
}

/** Per-buyer client for the cart and other personalized reads. */
export function createRequestStorefrontClient(request: StorefrontRequest) {
  return createStorefrontClient({
    type: "private",
    requestContext: createShopifyRequestContext({
      request,
      i18n,
      buyerIp: getBuyerIp(request.headers),
    }),
    config: getStorefrontEnv(),
  });
}

export type RequestStorefrontClient = ReturnType<
  typeof createRequestStorefrontClient
>;
