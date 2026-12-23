import { defineShopifyRouteTemplates } from "@shopify/hydrogen";

// Products, collections and the cart live at Shopify's default paths.
// Collection-scoped product URLs are canonicalized to the product page.
export const routeTemplates = defineShopifyRouteTemplates({
  productInCollection: "/products/:productHandle",
});
