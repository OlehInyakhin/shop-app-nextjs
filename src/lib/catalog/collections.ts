import "server-only";

import { gql, parseCollectionParams } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { canonicalBrowseEntries, pageVariables } from "@/lib/catalog/browse";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import {
  COLLECTION_CARD_FRAGMENT,
  IMAGE_FRAGMENT,
  PRODUCT_CARD_FRAGMENT,
} from "@/lib/catalog/fragments";
import { toStorefrontFilters } from "@/lib/filter-shapes";
import { staticStorefrontClient } from "@/lib/storefront-static";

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

const COLLECTIONS_QUERY = gql(
  `
  query Collections($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    collections(first: 100, sortKey: TITLE) {
      nodes {
        ...CollectionCard
        products(first: 1) {
          nodes {
            id
          }
        }
      }
    }
  }
`,
  [COLLECTION_CARD_FRAGMENT],
);

/**
 * One page of a collection for the given URL search string (filters, sort
 * and the `after` / `before` cursors, as hydrogen-collection-browser reads
 * them).
 */
export function getCollectionPage(handle: string, search = "") {
  const entries = canonicalBrowseEntries(
    new URLSearchParams(search),
    "COLLECTION_DEFAULT",
  );
  return loadCollectionPage(handle, new URLSearchParams(entries).toString());
}

async function loadCollectionPage(handle: string, search: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections, cacheTags.collection(handle));
  cacheTag(cacheTags.products);

  const params = new URLSearchParams(search);
  const browse = parseCollectionParams(params);

  const { data, errors } = await staticStorefrontClient.graphql(
    COLLECTION_PAGE_QUERY,
    {
      variables: {
        handle,
        ...pageVariables(params),
        filters:
          browse.filters.length > 0
            ? toStorefrontFilters(browse.filters)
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

/**
 * Collections for the `/collections` page. Empty ones are skipped, and so is
 * `all`: the page links to it separately.
 */
export async function getCollections() {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections, cacheTags.products);

  const { data, errors } =
    await staticStorefrontClient.graphql(COLLECTIONS_QUERY);
  assertNoGraphQLErrors("Collections", errors);

  return (data?.collections.nodes ?? []).filter(
    ({ handle, products }) => handle !== "all" && products.nodes.length > 0,
  );
}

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
