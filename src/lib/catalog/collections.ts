import "server-only";

import { gql, parseCollectionParams } from "@shopify/hydrogen";
import type { ProductFilter as StorefrontApiProductFilter } from "@shopify/hydrogen/storefront-api-types";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { IMAGE_FRAGMENT, PRODUCT_CARD_FRAGMENT } from "@/lib/catalog/fragments";
import { staticStorefrontClient } from "@/lib/storefront-static";

export const COLLECTION_PAGE_SIZE = 24;

const COLLECTION_PAGE_QUERY = gql(
  `
  query CollectionPage(
    $handle: String!
    $first: Int
    $last: Int
    $after: String
    $before: String
    $filters: [ProductFilter!]
    $sortKey: ProductCollectionSortKeys
    $reverse: Boolean
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    localization {
      country {
        currency {
          isoCode
        }
      }
    }
    collection(handle: $handle) {
      id
      handle
      title
      description
      seo {
        title
        description
      }
      image {
        ...ImageFields
      }
      products(
        first: $first
        last: $last
        after: $after
        before: $before
        filters: $filters
        sortKey: $sortKey
        reverse: $reverse
      ) {
        filters {
          id
          label
          type
          presentation
          values {
            id
            label
            count
            input
            swatch {
              color
            }
          }
        }
        nodes {
          ...ProductCard
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
          startCursor
          endCursor
        }
      }
    }
  }
`,
  [IMAGE_FRAGMENT, PRODUCT_CARD_FRAGMENT],
);

const COLLECTION_HANDLES_QUERY = gql(`
  query CollectionHandles($first: Int!) {
    collections(first: $first, sortKey: UPDATED_AT) {
      nodes {
        handle
      }
    }
  }
`);

/**
 * One page of a collection for the given URL search string (filters, sort
 * and the `after` / `before` cursors, as hydrogen-collection-browser reads
 * them). Pass the search as a string: it is part of the cache key.
 */
export async function getCollectionPage(handle: string, search: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections, cacheTags.collection(handle));
  cacheTag(cacheTags.products);

  const params = new URLSearchParams(search);
  const browse = parseCollectionParams(params);
  const after = params.get("after") || undefined;
  const before = params.get("before") || undefined;
  const page =
    before && !after
      ? { last: COLLECTION_PAGE_SIZE, before }
      : { first: COLLECTION_PAGE_SIZE, after };

  const { data, errors } = await staticStorefrontClient.graphql(
    COLLECTION_PAGE_QUERY,
    {
      variables: {
        handle,
        ...page,
        filters:
          browse.filters.length > 0
            ? (browse.filters as StorefrontApiProductFilter[])
            : undefined,
        sortKey: browse.sortKey,
        reverse: browse.reverse || undefined,
      },
    },
  );
  assertNoGraphQLErrors("CollectionPage", errors);

  const collection = data?.collection;
  if (!collection || !data) return null;

  const { products, ...meta } = collection;
  return {
    collection: meta,
    products: products.nodes,
    availableFilters: products.filters,
    pageInfo: products.pageInfo,
    currencyCode: data.localization.country.currency.isoCode,
  };
}

export type CollectionPageData = NonNullable<
  Awaited<ReturnType<typeof getCollectionPage>>
>;

/** Handles prerendered at build time; the rest render on first request. */
export async function getCollectionHandles(first = 10) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections);

  const { data, errors } = await staticStorefrontClient.graphql(
    COLLECTION_HANDLES_QUERY,
    { variables: { first } },
  );
  assertNoGraphQLErrors("CollectionHandles", errors);

  return data?.collections.nodes.map((node) => node.handle) ?? [];
}
