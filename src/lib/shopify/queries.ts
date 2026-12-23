import {
  COLLECTION_CARD_FRAGMENT,
  IMAGE_FRAGMENT,
  MONEY_FRAGMENT,
  PRODUCT_CARD_FRAGMENT,
} from "@/lib/shopify/fragments";

export const GET_FEATURED_PRODUCTS_QUERY = `#graphql
  query GetFeaturedProducts($first: Int = 8) {
    products(first: $first, sortKey: BEST_SELLING) {
      nodes {
        ...ProductCardFields
      }
    }
  }
  ${PRODUCT_CARD_FRAGMENT}
`;

export const GET_COLLECTION_BY_HANDLE_QUERY = `#graphql
  query GetCollectionByHandle($handle: String!, $first: Int = 12) {
    collection(handle: $handle) {
      ...CollectionCardFields
      products(first: $first) {
        nodes {
          ...ProductCardFields
        }
      }
    }
  }
  ${COLLECTION_CARD_FRAGMENT}
  ${PRODUCT_CARD_FRAGMENT}
`;

export const GET_FEATURED_COLLECTIONS_QUERY = `#graphql
  query GetFeaturedCollections($first: Int = 4) {
    collections(first: $first, sortKey: UPDATED_AT) {
      nodes {
        ...CollectionCardFields
      }
    }
  }
  ${COLLECTION_CARD_FRAGMENT}
`;

export const GET_COLLECTION_HANDLES_QUERY = `#graphql
  query GetCollectionHandles($first: Int = 24) {
    collections(first: $first, sortKey: UPDATED_AT) {
      nodes {
        handle
      }
    }
  }
`;

export const GET_PRODUCT_BY_HANDLE_QUERY = `#graphql
  query GetProductByHandle($handle: String!) {
    product(handle: $handle) {
      id
      handle
      title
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
          ...MoneyFields
        }
        maxVariantPrice {
          ...MoneyFields
        }
      }
      variants(first: 25) {
        nodes {
          id
          title
          availableForSale
          selectedOptions {
            name
            value
          }
          price {
            ...MoneyFields
          }
        }
      }
    }
  }
  ${IMAGE_FRAGMENT}
  ${MONEY_FRAGMENT}
`;

export const GET_PRODUCT_HANDLES_QUERY = `#graphql
  query GetProductHandles($first: Int = 48) {
    products(first: $first, sortKey: BEST_SELLING) {
      nodes {
        handle
      }
    }
  }
`;
