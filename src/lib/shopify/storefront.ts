import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import {
  adaptCollectionCard,
  adaptCart,
  adaptCollection,
  adaptProduct,
  adaptProductCard,
} from "@/lib/shopify/adapters";
import { storefrontRequest } from "@/lib/shopify/client";
import type {
  AddCartLinesMutation,
  AddCartLinesMutationVariables,
  CreateCartMutation,
  CreateCartMutationVariables,
  GetCollectionHandlesQuery,
  GetCollectionHandlesQueryVariables,
  GetCollectionByHandleQuery,
  GetCollectionByHandleQueryVariables,
  GetFeaturedCollectionsQuery,
  GetFeaturedCollectionsQueryVariables,
  GetFeaturedProductsQuery,
  GetFeaturedProductsQueryVariables,
  GetProductHandlesQuery,
  GetProductHandlesQueryVariables,
  GetProductByHandleQuery,
  GetProductByHandleQueryVariables,
  RemoveCartLinesMutation,
  RemoveCartLinesMutationVariables,
  UpdateCartLinesMutation,
  UpdateCartLinesMutationVariables,
} from "@/lib/shopify/generated/storefront.generated";
import {
  ADD_CART_LINES_MUTATION,
  CREATE_CART_MUTATION,
  REMOVE_CART_LINES_MUTATION,
  UPDATE_CART_LINES_MUTATION,
} from "@/lib/shopify/mutations";
import {
  GET_COLLECTION_BY_HANDLE_QUERY,
  GET_COLLECTION_HANDLES_QUERY,
  GET_FEATURED_COLLECTIONS_QUERY,
  GET_FEATURED_PRODUCTS_QUERY,
  GET_PRODUCT_HANDLES_QUERY,
  GET_PRODUCT_BY_HANDLE_QUERY,
} from "@/lib/shopify/queries";
import { shopifyTags } from "@/lib/shopify/tags";
import type {
  CollectionCard,
  ProductCard,
  ShopifyCart,
  ShopifyCollection,
  ShopifyProduct,
} from "@/lib/shopify/types";

function assertCartPayload(
  payload?: {
    cart?: Parameters<typeof adaptCart>[0];
    userErrors?: Array<{ message: string }>;
  } | null,
): ShopifyCart {
  const message = payload?.userErrors?.[0]?.message;

  if (message) {
    throw new Error(message);
  }

  const cart = adaptCart(payload?.cart);

  if (!cart) {
    throw new Error("Shopify cart response is missing required fields");
  }

  return cart;
}

export async function getFeaturedProducts(first = 8): Promise<ProductCard[]> {
  "use cache";

  cacheLife("hours");
  cacheTag(shopifyTags.products);

  const data = await storefrontRequest<
    GetFeaturedProductsQuery,
    GetFeaturedProductsQueryVariables
  >(GET_FEATURED_PRODUCTS_QUERY, { first });

  return (
    data?.products.nodes
      .map((product) => adaptProductCard(product))
      .filter((product): product is ProductCard => product !== null) ?? []
  );
}

export async function getFeaturedCollections(
  first = 4,
): Promise<CollectionCard[]> {
  "use cache";

  cacheLife("hours");
  cacheTag(shopifyTags.collections);

  const data = await storefrontRequest<
    GetFeaturedCollectionsQuery,
    GetFeaturedCollectionsQueryVariables
  >(GET_FEATURED_COLLECTIONS_QUERY, { first });

  return (
    data?.collections.nodes
      .map((collection) => adaptCollectionCard(collection))
      .filter(
        (collection): collection is CollectionCard => collection !== null,
      ) ?? []
  );
}

export async function getCollectionByHandle(
  handle: string,
  first = 12,
): Promise<ShopifyCollection | null> {
  "use cache";

  cacheLife("hours");
  cacheTag(shopifyTags.collections, shopifyTags.collection(handle));

  const data = await storefrontRequest<
    GetCollectionByHandleQuery,
    GetCollectionByHandleQueryVariables
  >(GET_COLLECTION_BY_HANDLE_QUERY, { handle, first });

  return adaptCollection(data?.collection);
}

export async function getCollectionHandles(first = 24): Promise<string[]> {
  "use cache";

  cacheLife("hours");
  cacheTag(shopifyTags.collections);

  const data = await storefrontRequest<
    GetCollectionHandlesQuery,
    GetCollectionHandlesQueryVariables
  >(GET_COLLECTION_HANDLES_QUERY, { first });

  return (
    data?.collections.nodes
      .map((collection) => collection.handle)
      .filter((handle): handle is string => Boolean(handle)) ?? []
  );
}

export async function getProductByHandle(
  handle: string,
): Promise<ShopifyProduct | null> {
  "use cache";

  cacheLife("hours");
  cacheTag(shopifyTags.products, shopifyTags.product(handle));

  const data = await storefrontRequest<
    GetProductByHandleQuery,
    GetProductByHandleQueryVariables
  >(GET_PRODUCT_BY_HANDLE_QUERY, { handle });

  return adaptProduct(data?.product);
}

export async function getProductHandles(first = 48): Promise<string[]> {
  "use cache";

  cacheLife("hours");
  cacheTag(shopifyTags.products);

  const data = await storefrontRequest<
    GetProductHandlesQuery,
    GetProductHandlesQueryVariables
  >(GET_PRODUCT_HANDLES_QUERY, { first });

  return (
    data?.products.nodes
      .map((product) => product.handle)
      .filter((handle): handle is string => Boolean(handle)) ?? []
  );
}

export async function createCart(
  lines?: CreateCartMutationVariables["lines"],
): Promise<ShopifyCart> {
  const data = await storefrontRequest<
    CreateCartMutation,
    CreateCartMutationVariables
  >(CREATE_CART_MUTATION, { lines });

  return assertCartPayload(data?.cartCreate);
}

export async function addCartLines(
  cartId: AddCartLinesMutationVariables["cartId"],
  lines: AddCartLinesMutationVariables["lines"],
): Promise<ShopifyCart> {
  const data = await storefrontRequest<
    AddCartLinesMutation,
    AddCartLinesMutationVariables
  >(ADD_CART_LINES_MUTATION, { cartId, lines });

  return assertCartPayload(data?.cartLinesAdd);
}

export async function updateCartLines(
  cartId: UpdateCartLinesMutationVariables["cartId"],
  lines: UpdateCartLinesMutationVariables["lines"],
): Promise<ShopifyCart> {
  const data = await storefrontRequest<
    UpdateCartLinesMutation,
    UpdateCartLinesMutationVariables
  >(UPDATE_CART_LINES_MUTATION, { cartId, lines });

  return assertCartPayload(data?.cartLinesUpdate);
}

export async function removeCartLines(
  cartId: RemoveCartLinesMutationVariables["cartId"],
  lineIds: RemoveCartLinesMutationVariables["lineIds"],
): Promise<ShopifyCart> {
  const data = await storefrontRequest<
    RemoveCartLinesMutation,
    RemoveCartLinesMutationVariables
  >(REMOVE_CART_LINES_MUTATION, { cartId, lineIds });

  return assertCartPayload(data?.cartLinesRemove);
}
