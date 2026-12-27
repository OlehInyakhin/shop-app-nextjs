import { gql, type StorefrontApi } from "@shopify/hydrogen";

export const IMAGE_FRAGMENT = gql(`
  fragment ImageFields on Image {
    id
    url
    altText
    width
    height
  }
`);

export const PRODUCT_CARD_FRAGMENT = gql(
  `
  fragment ProductCard on Product {
    id
    handle
    title
    availableForSale
    featuredImage {
      ...ImageFields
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
    compareAtPriceRange {
      minVariantPrice {
        amount
        currencyCode
      }
    }
    options(first: 3) {
      name
      optionValues {
        name
        swatch {
          color
        }
      }
    }
    selectedOrFirstAvailableVariant {
      id
      image {
        ...ImageFields
      }
      selectedOptions {
        name
        value
      }
    }
  }
`,
  [IMAGE_FRAGMENT],
);

export const COLLECTION_CARD_FRAGMENT = gql(
  `
  fragment CollectionCard on Collection {
    id
    handle
    title
    description
    image {
      ...ImageFields
    }
  }
`,
  [IMAGE_FRAGMENT],
);

// Shape queries: the only way to get a standalone fragment's result type
// from Hydrogen's branded gql() strings.
export const PRODUCT_CARD_SHAPE = gql(
  `query { products(first: 1) { nodes { ...ProductCard } } }`,
  [PRODUCT_CARD_FRAGMENT],
);
export const COLLECTION_CARD_SHAPE = gql(
  `query { collections(first: 1) { nodes { ...CollectionCard } } }`,
  [COLLECTION_CARD_FRAGMENT],
);

export type ProductCardData = StorefrontApi.ResultOf<
  typeof PRODUCT_CARD_SHAPE
>["products"]["nodes"][number];

export type CollectionCardData = StorefrontApi.ResultOf<
  typeof COLLECTION_CARD_SHAPE
>["collections"]["nodes"][number];
