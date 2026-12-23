import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import {
  COLLECTION_CARD_FRAGMENT,
  PRODUCT_CARD_FRAGMENT,
} from "@/lib/catalog/fragments";
import { staticStorefrontClient } from "@/lib/storefront-static";

const FEATURED_COLLECTIONS_QUERY = gql(
  `
  query FeaturedCollections($first: Int!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    collections(first: $first, sortKey: UPDATED_AT) {
      nodes {
        ...CollectionCard
      }
    }
  }
`,
  [COLLECTION_CARD_FRAGMENT],
);

// Interim collection query. Phase 3 replaces it with the
// hydrogen-collection-browser shape (filters, sort, pagination).
const COLLECTION_QUERY = gql(
  `
  query Collection($handle: String!, $first: Int!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      ...CollectionCard
      products(first: $first) {
        nodes {
          ...ProductCard
        }
      }
    }
  }
`,
  [COLLECTION_CARD_FRAGMENT, PRODUCT_CARD_FRAGMENT],
);

export async function getFeaturedCollections(first = 4) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections);

  const { data, errors } = await staticStorefrontClient.graphql(
    FEATURED_COLLECTIONS_QUERY,
    { variables: { first } },
  );
  assertNoGraphQLErrors("FeaturedCollections", errors);

  return data?.collections.nodes ?? [];
}

export async function getCollection(handle: string, first = 24) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections, cacheTags.collection(handle));

  const { data, errors } = await staticStorefrontClient.graphql(
    COLLECTION_QUERY,
    { variables: { handle, first } },
  );
  assertNoGraphQLErrors("Collection", errors);

  return data?.collection ?? null;
}
