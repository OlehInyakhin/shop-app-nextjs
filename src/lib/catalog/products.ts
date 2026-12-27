import "server-only";

import {
  getSelectedProductOptions,
  gql,
  type SelectedOption,
  type StorefrontApi,
} from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { IMAGE_FRAGMENT } from "@/lib/catalog/fragments";
import { staticStorefrontClient } from "@/lib/storefront-static";

// Storefront search filter for products sold in the catalog: free cart-tier
// gifts (tag `gift`) and the gift card stay out of listings.
const SELLABLE_PRODUCTS_FILTER = "NOT tag:gift AND NOT product_type:giftcard";

/** Tag of free cart-tier gifts: added by the cart, never sold on a PDP. */
const GIFT_TAG = "gift";

const VARIANT_FRAGMENT = gql(
  `
  fragment ProductVariantFields on ProductVariant {
    id
    title
    availableForSale
    sku
    selectedOptions {
      name
      value
    }
    price {
      amount
      currencyCode
    }
    compareAtPrice {
      amount
      currencyCode
    }
    image {
      ...ImageFields
    }
    product {
      handle
      title
    }
  }
`,
  [IMAGE_FRAGMENT],
);

// Shape from the hydrogen-variant-form skill, plus gallery, content and
// metafields for the page.
const PRODUCT_QUERY = gql(
  `
  query Product(
    $handle: String!
    $selectedOptions: [SelectedOptionInput!]!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      handle
      title
      vendor
      productType
      tags
      description
      descriptionHtml
      seo {
        title
        description
      }
      isGiftCard
      requiresSellingPlan
      availableForSale
      encodedVariantExistence
      encodedVariantAvailability
      featuredImage {
        ...ImageFields
      }
      images(first: 20) {
        nodes {
          ...ImageFields
        }
      }
      options {
        name
        optionValues {
          name
          firstSelectableVariant {
            ...ProductVariantFields
          }
          swatch {
            color
            image {
              previewImage {
                url
              }
            }
          }
        }
      }
      selectedOrFirstAvailableVariant(
        selectedOptions: $selectedOptions
        ignoreUnknownOptions: true
        caseInsensitiveMatch: true
      ) {
        ...ProductVariantFields
      }
      adjacentVariants(
        selectedOptions: $selectedOptions
        ignoreUnknownOptions: true
        caseInsensitiveMatch: true
      ) {
        ...ProductVariantFields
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
      rating: metafield(namespace: "reviews", key: "rating") {
        value
      }
      ratingCount: metafield(namespace: "reviews", key: "rating_count") {
        value
      }
      # Published reviews only: Draft entries of the publishable definition
      # are not returned by the Storefront API.
      reviews: metafield(namespace: "custom", key: "reviews") {
        references(first: 20) {
          nodes {
            ... on Metaobject {
              id
              rating: field(key: "rating") {
                value
              }
              title: field(key: "title") {
                value
              }
              body: field(key: "body") {
                value
              }
              author: field(key: "author") {
                value
              }
              date: field(key: "date") {
                value
              }
            }
          }
        }
      }
      metafields(
        identifiers: [
          { namespace: "custom", key: "origin" }
          { namespace: "custom", key: "process" }
          { namespace: "custom", key: "roast_level" }
          { namespace: "custom", key: "tasting_notes" }
          { namespace: "custom", key: "altitude" }
          { namespace: "custom", key: "capacity" }
          { namespace: "custom", key: "material" }
          { namespace: "custom", key: "dishwasher_safe" }
          { namespace: "custom", key: "microwave_safe" }
        ]
      ) {
        key
        type
        value
      }
    }
  }
`,
  [IMAGE_FRAGMENT, VARIANT_FRAGMENT],
);

const PRODUCT_HANDLES_QUERY = gql(`
  query ProductHandles($first: Int!, $query: String) {
    products(first: $first, sortKey: BEST_SELLING, query: $query) {
      nodes {
        handle
      }
    }
  }
`);

export type ProductDetail = NonNullable<
  StorefrontApi.ResultOf<typeof PRODUCT_QUERY>["product"]
>;

/**
 * What the client-side variant form needs. Descriptions, metafields and
 * reviews render on the server and stay out of the client payload.
 */
export type ProductFormData = Omit<
  ProductDetail,
  | "description"
  | "descriptionHtml"
  | "metafields"
  | "rating"
  | "ratingCount"
  | "reviews"
  | "seo"
  | "tags"
>;

export function toProductFormData(product: ProductDetail): ProductFormData {
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    vendor: product.vendor,
    productType: product.productType,
    isGiftCard: product.isGiftCard,
    requiresSellingPlan: product.requiresSellingPlan,
    availableForSale: product.availableForSale,
    encodedVariantExistence: product.encodedVariantExistence,
    encodedVariantAvailability: product.encodedVariantAvailability,
    featuredImage: product.featuredImage,
    images: product.images,
    options: product.options,
    selectedOrFirstAvailableVariant: product.selectedOrFirstAvailableVariant,
    adjacentVariants: product.adjacentVariants,
    priceRange: product.priceRange,
  };
}

export function isSellable(
  product: ProductDetail | null,
): product is ProductDetail {
  return product != null && !product.tags.includes(GIFT_TAG);
}

/** A product with its first available variant selected. */
export function getProduct(handle: string) {
  return loadProduct(handle, []);
}

/**
 * The same product with the variant from the URL's option params
 * (`?Size=1+kg`). Only the product's real options and values reach the cache
 * key: tracking params (`utm_*`, `gclid`) reuse the default entry.
 */
export function getProductSelection(product: ProductDetail, search: string) {
  const selectedOptions = matchProductOptions(product, search);
  return selectedOptions.length > 0
    ? loadProduct(product.handle, selectedOptions)
    : Promise.resolve(product);
}

/** URL params matched to option names and values, in the product's order. */
function matchProductOptions(
  product: ProductDetail,
  search: string,
): SelectedOption[] {
  const requested = getSelectedProductOptions({
    searchParams: new URLSearchParams(search),
  });
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

  return product.options.flatMap((option) => {
    const param = requested.find(({ name }) => same(name, option.name));
    const value =
      param && option.optionValues.find(({ name }) => same(name, param.value));
    return value ? [{ name: option.name, value: value.name }] : [];
  });
}

async function loadProduct(handle: string, selectedOptions: SelectedOption[]) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.product(handle));

  const { data, errors } = await staticStorefrontClient.graphql(PRODUCT_QUERY, {
    variables: { handle, selectedOptions },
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
    { variables: { first, query: SELLABLE_PRODUCTS_FILTER } },
  );
  assertNoGraphQLErrors("ProductHandles", errors);

  return data?.products.nodes.map((product) => product.handle) ?? [];
}
