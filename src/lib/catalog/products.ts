import "server-only";

import { gql, type StorefrontApi } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { IMAGE_FRAGMENT, PRODUCT_CARD_FRAGMENT } from "@/lib/catalog/fragments";
import { staticStorefrontClient } from "@/lib/storefront-static";

// Storefront search filter for products sold in the catalog: free cart-tier
// gifts (tag `gift`) and the gift card stay out of listings.
const SELLABLE_PRODUCTS_FILTER = "NOT tag:gift AND NOT product_type:giftcard";

const FEATURED_PRODUCTS_QUERY = gql(
  `
  query FeaturedProducts(
    $first: Int!
    $query: String
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    products(first: $first, sortKey: BEST_SELLING, query: $query) {
      nodes {
        ...ProductCard
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

// Interim PDP query. Phase 4 replaces it with the hydrogen-variant-form shape
// (selectedOrFirstAvailableVariant, adjacentVariants, encodedVariantExistence).
const PRODUCT_QUERY = gql(
  `
  query Product($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      handle
      title
      vendor
      description
      availableForSale
      featuredImage {
        ...ImageFields
      }
      images(first: 12) {
        nodes {
          ...ImageFields
        }
      }
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
        maxVariantPrice {
          amount
          currencyCode
        }
      }
      variants(first: 50) {
        nodes {
          id
          title
          availableForSale
          selectedOptions {
            name
            value
          }
          price {
            amount
            currencyCode
          }
        }
      }
    }
  }
`,
  [IMAGE_FRAGMENT],
);

const PRODUCT_HANDLES_QUERY = gql(`
  query ProductHandles($first: Int!) {
    products(first: $first, sortKey: BEST_SELLING) {
      nodes {
        handle
      }
    }
  }
`);

export type ProductDetail = NonNullable<
  StorefrontApi.ResultOf<typeof PRODUCT_QUERY>["product"]
>;

export async function getFeaturedProducts(first = 8) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.products);

  const { data, errors } = await staticStorefrontClient.graphql(
    FEATURED_PRODUCTS_QUERY,
    { variables: { first, query: SELLABLE_PRODUCTS_FILTER } },
  );
  assertNoGraphQLErrors("FeaturedProducts", errors);

  return data?.products.nodes ?? [];
}

export async function getProduct(handle: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.products, cacheTags.product(handle));

  const { data, errors } = await staticStorefrontClient.graphql(PRODUCT_QUERY, {
    variables: { handle },
  });
  assertNoGraphQLErrors("Product", errors);

  return data?.product ?? null;
}

export async function getProductHandles(first = 50) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.products);

  const { data, errors } = await staticStorefrontClient.graphql(
    PRODUCT_HANDLES_QUERY,
    { variables: { first } },
  );
  assertNoGraphQLErrors("ProductHandles", errors);

  return data?.products.nodes.map((product) => product.handle) ?? [];
}
