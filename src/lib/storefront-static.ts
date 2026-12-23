import "server-only";

import { i18n } from "@/lib/i18n";
import { createStaticStorefrontClient } from "@/lib/storefront-client";

/**
 * Module-scoped client for all catalog reads. No `headers()`, no buyer IP:
 * safe inside `"use cache"` functions. Caching lives at the `use cache`
 * boundary, never in the client's `cache` option.
 */
export const staticStorefrontClient = createStaticStorefrontClient(
  i18n.defaultLocale,
);
