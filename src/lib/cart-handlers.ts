import { createCartServerHandlers } from "@shopify/hydrogen";

/**
 * Cart server handlers, registered in `proxy.ts` through `handleShopifyRoutes`
 * (`/api/cart`, cart permalinks, `/checkout`, discount links). The cart UI
 * comes in phase 5 (hydrogen-cart-ui skill).
 */
export const cartHandlers = createCartServerHandlers();
