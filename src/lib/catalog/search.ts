import "server-only";

import { gql, parseCollectionParams } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { canonicalBrowseEntries, pageVariables } from "@/lib/catalog/browse";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { PRODUCT_CARD_FRAGMENT } from "@/lib/catalog/fragments";
import { toStorefrontFilters } from "@/lib/filter-shapes";
import { GIFT_PRODUCT_TYPE, isGift } from "@/lib/gifts";
import { staticStorefrontClient } from "@/lib/storefront-static";

const MAX_TERM_LENGTH = 100;

const SEARCH_QUERY = gql(
  `
  query SearchProducts(
    $term: String!
    $first: Int
    $last: Int
    $after: String
    $before: String
    $filters: [ProductFilter!]
    $sortKey: SearchSortKeys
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
    search(
      query: $term
      types: PRODUCT
      prefix: LAST
      first: $first
      last: $last
      after: $after
      before: $before
      productFilters: $filters
      sortKey: $sortKey
      reverse: $reverse
    ) {
      totalCount
      productFilters {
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
        ... on Product {
          tags
          ...ProductCard
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

/** The `q` param as the shopper meant it. */
export function searchTerm(search: string) {
  return (new URLSearchParams(search).get("q") ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MAX_TERM_LENGTH);
}

/** One page of product search results for a URL search string. */
export async function getSearchPage(search: string) {
  const term = searchTerm(search);
  if (!term) return null;
  // Search ignores case, so the cache key does too.
  const entries = canonicalBrowseEntries(
    new URLSearchParams(search),
    "RELEVANCE",
  );
  return loadSearchPage(
    term.toLowerCase(),
    new URLSearchParams(entries).toString(),
  );
}

/** The "Gift" product type, which would filter down to nothing. */
function isGiftTypeFilter(input: string) {
  const { productType } = JSON.parse(input) as { productType?: string };
  return productType === GIFT_PRODUCT_TYPE;
}

async function loadSearchPage(term: string, search: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.products);

  const params = new URLSearchParams(search);
  const browse = parseCollectionParams(params);
  // Search sorts by relevance or price only.
  const byPrice = browse.sortKey === "PRICE";

  const { data, errors } = await staticStorefrontClient.graphql(SEARCH_QUERY, {
    variables: {
      term,
      ...pageVariables(params),
      filters:
        browse.filters.length > 0
          ? toStorefrontFilters(browse.filters)
          : undefined,
      sortKey: byPrice ? "PRICE" : "RELEVANCE",
      reverse: (byPrice && browse.reverse) || undefined,
    },
  });
  assertNoGraphQLErrors("SearchProducts", errors);
  if (!data) throw new Error("SearchProducts returned no data");

  // Free cart-tier gifts are not sold. They are dropped here because a
  // `NOT tag:gift` in the term makes Shopify match the whole catalog.
  const found = data.search.nodes.filter((node) => "handle" in node);
  const products = found.filter((product) => !isGift(product));

  return {
    products,
    totalCount: data.search.totalCount - (found.length - products.length),
    availableFilters: data.search.productFilters.map((filter) => ({
      ...filter,
      values: filter.values.filter((value) => !isGiftTypeFilter(value.input)),
    })),
    pageInfo: data.search.pageInfo,
    currencyCode: data.localization.country.currency.isoCode,
  };
}
