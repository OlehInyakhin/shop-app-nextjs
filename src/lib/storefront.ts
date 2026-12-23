import "server-only";

import { headers } from "next/headers";
import { cache } from "react";

import { createRequestStorefrontClient } from "@/lib/storefront-client";

/**
 * Request-scoped Storefront client for Server Components. Reading `headers()`
 * makes the caller dynamic, so use it only for personalized data (cart).
 * Catalog reads go through `staticStorefrontClient`.
 */
export const getStorefrontClient = cache(async () =>
  createRequestStorefrontClient({ headers: await headers() }),
);
