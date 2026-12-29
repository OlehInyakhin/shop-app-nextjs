import { defineShopifyI18n } from "@shopify/hydrogen";

// Single-locale storefront. Add `routing` to serve CA or other markets
// (see the hydrogen-markets skill).
export const i18n = defineShopifyI18n({
  defaultLocale: { language: "EN", country: "US", currency: "USD" },
});
