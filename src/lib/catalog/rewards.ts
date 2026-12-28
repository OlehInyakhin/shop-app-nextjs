import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import type { CartReward } from "@/lib/cart-rewards";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { staticStorefrontClient } from "@/lib/storefront-static";

const CART_REWARDS_QUERY = gql(`
  query CartRewards($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    metaobjects(type: "cart_reward", first: 20) {
      nodes {
        id
        title: field(key: "title") {
          value
        }
        threshold: field(key: "threshold") {
          value
        }
        gift: field(key: "gift") {
          value
          reference {
            ... on Product {
              selectedOrFirstAvailableVariant {
                id
                availableForSale
              }
            }
          }
        }
      }
    }
  }
`);

/** Cart value rewards (free gifts, free shipping), lowest threshold first. */
export async function getCartRewards(): Promise<CartReward[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content, cacheTags.products);

  const { data, errors } =
    await staticStorefrontClient.graphql(CART_REWARDS_QUERY);
  assertNoGraphQLErrors("CartRewards", errors);

  return (data?.metaobjects.nodes ?? [])
    .flatMap((node): CartReward[] => {
      const title = node.title?.value;
      const threshold = Number(node.threshold?.value);
      if (!title || !(threshold > 0)) return [];

      const base = { id: node.id, title, threshold };
      if (!node.gift?.value) return [{ ...base, gift: null }];
      const product = node.gift.reference;
      const variant =
        product && "selectedOrFirstAvailableVariant" in product
          ? product.selectedOrFirstAvailableVariant
          : null;
      // The gift product is unpublished: do not promise it.
      if (!variant) return [];
      return [
        {
          ...base,
          gift: {
            variantId: variant.id,
            availableForSale: variant.availableForSale,
          },
        },
      ];
    })
    .sort((a, b) => a.threshold - b.threshold);
}
