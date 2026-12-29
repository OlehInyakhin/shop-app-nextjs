import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { toRichText } from "@/lib/rich-text";
import { staticStorefrontClient } from "@/lib/storefront-static";

const PAGE_QUERY = gql(`
  query Page($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    page(handle: $handle) {
      handle
      title
      body
      bodySummary
      seo {
        title
        description
      }
    }
  }
`);

const PAGE_HANDLES_QUERY = gql(`
  query PageHandles($first: Int!) {
    pages(first: $first) {
      nodes {
        handle
      }
    }
  }
`);

/** Admin → Content → Pages. `null` when the page is missing or unpublished. */
export async function getPage(handle: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);

  const { data, errors } = await staticStorefrontClient.graphql(PAGE_QUERY, {
    variables: { handle },
  });
  assertNoGraphQLErrors("Page", errors);

  const page = data?.page;
  return page ? { ...page, body: toRichText(page.body) } : null;
}

/** Handles prerendered at build time; the rest render on first request. */
export async function getPageHandles(first = 20) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);

  const { data, errors } = await staticStorefrontClient.graphql(
    PAGE_HANDLES_QUERY,
    { variables: { first } },
  );
  assertNoGraphQLErrors("PageHandles", errors);

  return data?.pages.nodes.map((page) => page.handle) ?? [];
}
