import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { toRichText } from "@/lib/rich-text";
import { staticStorefrontClient } from "@/lib/storefront-static";

// The Storefront API has no lookup by handle: every policy is a shop field.
const POLICIES_QUERY = gql(`
  query Policies($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    shop {
      shippingPolicy { id handle title body }
      refundPolicy { id handle title body }
      privacyPolicy { id handle title body }
      termsOfService { id handle title body }
      termsOfSale { id handle title body }
      legalNotice { id handle title body }
      contactInformation { id handle title body }
      subscriptionPolicy { id handle title body }
    }
  }
`);

async function fetchPolicies() {
  const { data, errors } = await staticStorefrontClient.graphql(POLICIES_QUERY);
  assertNoGraphQLErrors("Policies", errors);
  if (!data) return [];

  const { shop } = data;
  return [
    shop.shippingPolicy,
    shop.refundPolicy,
    shop.privacyPolicy,
    shop.termsOfService,
    shop.termsOfSale,
    shop.legalNotice,
    shop.contactInformation,
    shop.subscriptionPolicy,
  ].filter((policy) => policy !== null && policy !== undefined);
}

/** Admin → Settings → Policies. `null` when the policy is not filled in. */
export async function getPolicy(handle: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);

  const policy = (await fetchPolicies()).find((item) => item.handle === handle);
  return policy
    ? {
        handle: policy.handle,
        title: policy.title,
        body: toRichText(policy.body),
      }
    : null;
}

/**
 * Policies the merchant wrote, for the footer. Shopify's default subscription
 * policy has no ID: it stays reachable by URL but is not advertised.
 */
export async function getPolicyLinks() {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);

  return (await fetchPolicies())
    .filter((policy) => policy.id)
    .map(({ handle, title }) => ({ handle, title }));
}
