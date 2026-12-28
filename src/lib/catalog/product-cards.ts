import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { PRODUCT_CARD_FRAGMENT } from "@/lib/catalog/fragments";
import { isGift } from "@/lib/gifts";
import { staticStorefrontClient } from "@/lib/storefront-static";

const PRODUCT_CARD_QUERY = gql(
  `
  query ProductCardByHandle(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      tags
      ...ProductCard
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

/** One product card; `null` when the product is missing or is a free gift. */
export async function getProductCard(handle: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.product(handle));

  const { data, errors } = await staticStorefrontClient.graphql(
    PRODUCT_CARD_QUERY,
    { variables: { handle } },
  );
  assertNoGraphQLErrors("ProductCardByHandle", errors);

  const product = data?.product;
  return product && !isGift(product) ? product : null;
}
