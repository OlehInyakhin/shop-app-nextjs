import "server-only";

import { createStorefrontApiClient } from "@shopify/storefront-api-client";

const storeDomain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
const publicAccessToken = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
const apiVersion = process.env.SHOPIFY_STOREFRONT_API_VERSION ?? "2026-10";

if (!storeDomain) {
  throw new Error("Missing NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN");
}

if (!publicAccessToken) {
  throw new Error("Missing SHOPIFY_STOREFRONT_ACCESS_TOKEN");
}

function normalizeStoreDomain(domain: string) {
  return domain.startsWith("http://") || domain.startsWith("https://")
    ? domain
    : `https://${domain}`;
}

export const storefrontClient = createStorefrontApiClient({
  apiVersion,
  clientName: "shopify-nextjs-storefront",
  publicAccessToken,
  storeDomain: normalizeStoreDomain(storeDomain),
});

export async function storefrontRequest<
  TData,
  TVariables extends Record<string, unknown> = Record<string, unknown>,
>(query: string, variables?: TVariables) {
  const response = await storefrontClient.request<TData>(query, { variables });

  if (response.errors) {
    throw new Error(
      response.errors.message || "Shopify Storefront API request failed",
    );
  }

  return response.data;
}
