import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { PRODUCT_CARD_FRAGMENT } from "@/lib/catalog/fragments";
import { isGift } from "@/lib/gifts";
import { staticStorefrontClient } from "@/lib/storefront-static";

const PRODUCT_PAIRS_QUERY = gql(
  `
  query ProductPairs(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    complementary: productRecommendations(
      productHandle: $handle
      intent: COMPLEMENTARY
    ) {
      tags
      isGiftCard
      ...ProductCard
      selectedOrFirstAvailableVariant {
        title
        price {
          amount
          currencyCode
        }
      }
    }
    related: productRecommendations(productHandle: $handle, intent: RELATED) {
      tags
      isGiftCard
      ...ProductCard
      selectedOrFirstAvailableVariant {
        title
        price {
          amount
          currencyCode
        }
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

/**
 * Products to show next to `handle`: the complementary ones picked in the
 * Search & Discovery app first, then related ones chosen by Shopify.
 */
export async function getProductPairs(handle: string, limit = 4) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.products);

  const { data, errors } = await staticStorefrontClient.graphql(
    PRODUCT_PAIRS_QUERY,
    { variables: { handle } },
  );
  assertNoGraphQLErrors("ProductPairs", errors);

  const seen = new Set([handle]);
  return [...(data?.complementary ?? []), ...(data?.related ?? [])]
    .filter((product) => {
      if (seen.has(product.handle)) return false;
      seen.add(product.handle);
      return (
        product.availableForSale && !product.isGiftCard && !isGift(product)
      );
    })
    .slice(0, limit);
}

export type ProductPair = Awaited<ReturnType<typeof getProductPairs>>[number];

/** What a cart suggestion needs: its first available variant. */
export function toCartSuggestion(product: ProductPair) {
  const variant = product.selectedOrFirstAvailableVariant;
  if (!variant) return null;
  return {
    handle: product.handle,
    title: product.title,
    imageUrl: (variant.image ?? product.featuredImage)?.url ?? null,
    variantId: variant.id,
    variantTitle: variant.title === "Default Title" ? null : variant.title,
    price: variant.price,
  };
}

export type CartSuggestion = NonNullable<ReturnType<typeof toCartSuggestion>>;
