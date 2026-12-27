import { createCartServerHandlers } from "@shopify/hydrogen";

/**
 * Cart server handlers, registered in `proxy.ts` through `handleShopifyRoutes`
 * (`/api/cart`, cart permalinks, `/checkout`, discount links). `/cart`
 * also reads the cart through them on the server.
 */
export const cartHandlers = createCartServerHandlers();
