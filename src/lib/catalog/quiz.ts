import "server-only";

import { gql } from "@shopify/hydrogen";

import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import type { QuizCoffee } from "@/lib/coffee-quiz";
import { isGift } from "@/lib/gifts";
import { staticStorefrontClient } from "@/lib/storefront-static";

const QUIZ_COFFEES_QUERY = gql(`
  query QuizCoffees(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(first: 50) {
        nodes {
          id
          handle
          title
          tags
          featuredImage {
            url
          }
          roast: metafield(namespace: "custom", key: "roast_level") {
            value
          }
          notes: metafield(namespace: "custom", key: "tasting_notes") {
            value
          }
          variants(first: 30) {
            nodes {
              id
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
    }
  }
`);

/** Coffees of a collection for the quiz. Call it inside `"use cache"`. */
export async function loadQuizCoffees(handle: string): Promise<QuizCoffee[]> {
  const { data, errors } = await staticStorefrontClient.graphql(
    QUIZ_COFFEES_QUERY,
    { variables: { handle } },
  );
  assertNoGraphQLErrors("QuizCoffees", errors);

  return (data?.collection?.products.nodes ?? [])
    .filter((product) => !isGift(product))
    .map((product) => ({
      id: product.id,
      handle: product.handle,
      title: product.title,
      imageUrl: product.featuredImage?.url ?? null,
      roast: product.roast?.value ?? null,
      notes: product.notes ? (JSON.parse(product.notes.value) as string[]) : [],
      tags: product.tags,
      variants: product.variants.nodes
        .filter((variant) => variant.availableForSale)
        .map(({ id, selectedOptions, price }) => ({
          id,
          options: selectedOptions,
          price,
        })),
    }));
}
