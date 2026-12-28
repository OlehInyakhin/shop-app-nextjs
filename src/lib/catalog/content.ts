import "server-only";

import { gql, type StorefrontApi } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import {
  COLLECTION_CARD_FRAGMENT,
  IMAGE_FRAGMENT,
  PRODUCT_CARD_FRAGMENT,
} from "@/lib/catalog/fragments";
import { staticStorefrontClient } from "@/lib/storefront-static";

const SECTION_PRODUCTS_LIMIT = 4;

// One flat selection for every section type (see scripts/seed/content.json):
// a field that a type lacks comes back as null.
const LANDING_PAGE_QUERY = gql(
  `
  query LandingPage(
    $handle: String!
    $productsLimit: Int!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    metaobject(handle: { type: "landing_page", handle: $handle }) {
      id
      title: field(key: "title") {
        value
      }
      sections: field(key: "sections") {
        references(first: 20) {
          nodes {
            ... on Metaobject {
              id
              type
              heading: field(key: "heading") {
                value
              }
              subheading: field(key: "subheading") {
                value
              }
              ctaLabel: field(key: "cta_label") {
                value
              }
              ctaCollection: field(key: "cta_collection") {
                reference {
                  ... on Collection {
                    handle
                  }
                }
              }
              slides: field(key: "slides") {
                references(first: 6) {
                  nodes {
                    ... on Metaobject {
                      id
                      heading: field(key: "heading") {
                        value
                      }
                      subheading: field(key: "subheading") {
                        value
                      }
                      ctaLabel: field(key: "cta_label") {
                        value
                      }
                      ctaCollection: field(key: "cta_collection") {
                        reference {
                          ... on Collection {
                            handle
                          }
                        }
                      }
                      image: field(key: "image") {
                        reference {
                          ... on MediaImage {
                            image {
                              ...ImageFields
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              image: field(key: "image") {
                reference {
                  ... on MediaImage {
                    image {
                      ...ImageFields
                    }
                  }
                }
              }
              collections: field(key: "collections") {
                references(first: 8) {
                  nodes {
                    ... on Collection {
                      ...CollectionCard
                    }
                  }
                }
              }
              collection: field(key: "collection") {
                reference {
                  ... on Collection {
                    handle
                    products(first: $productsLimit) {
                      nodes {
                        ...ProductCard
                      }
                    }
                  }
                }
              }
              items: field(key: "items") {
                references(first: 20) {
                  nodes {
                    ... on Metaobject {
                      id
                      title: field(key: "title") {
                        value
                      }
                      body: field(key: "body") {
                        value
                      }
                      icon: field(key: "icon") {
                        value
                      }
                      question: field(key: "question") {
                        value
                      }
                      answer: field(key: "answer") {
                        value
                      }
                      video: field(key: "video") {
                        reference {
                          ... on Video {
                            alt
                            previewImage {
                              url
                            }
                            sources {
                              url
                              mimeType
                              height
                            }
                          }
                        }
                      }
                      product: field(key: "product") {
                        reference {
                          ... on Product {
                            handle
                            title
                            featuredImage {
                              url
                            }
                            priceRange {
                              minVariantPrice {
                                amount
                                currencyCode
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`,
  [IMAGE_FRAGMENT, COLLECTION_CARD_FRAGMENT, PRODUCT_CARD_FRAGMENT],
);

type RawSection = NonNullable<
  NonNullable<
    StorefrontApi.ResultOf<typeof LANDING_PAGE_QUERY>["metaobject"]
  >["sections"]
>["references"] extends infer R
  ? R extends { nodes: Array<infer N> }
    ? N
    : never
  : never;

type MetaobjectSection = Extract<RawSection, { type: string }>;

function text(field: { value: string | null } | null | undefined) {
  return field?.value?.trim() || null;
}

function referenceOf<T>(
  field: { reference?: T | null } | null | undefined,
): T | null {
  return field?.reference ?? null;
}

function nodesOf<T>(
  field: { references?: { nodes: T[] } | null } | null | undefined,
): T[] {
  return field?.references?.nodes ?? [];
}

/** Narrows a metaobject reference union to the members that hold `key`. */
function having<K extends string>(key: K) {
  return <T extends object>(node: T): node is Extract<T, Record<K, unknown>> =>
    key in node;
}

type RawHeroSlide = Pick<
  MetaobjectSection,
  "id" | "heading" | "subheading" | "ctaLabel" | "ctaCollection" | "image"
>;

function toHeroSlide(raw: RawHeroSlide) {
  const cta = referenceOf(raw.ctaCollection);
  const media = referenceOf(raw.image);
  return {
    id: raw.id,
    heading: text(raw.heading) ?? "",
    subheading: text(raw.subheading),
    ctaLabel: text(raw.ctaLabel),
    ctaCollectionHandle: cta && "handle" in cta ? cta.handle : null,
    image: media && "image" in media ? (media.image ?? null) : null,
  };
}

export type HeroSlide = ReturnType<typeof toHeroSlide>;

type RawItem = Extract<
  NonNullable<
    NonNullable<MetaobjectSection["items"]>["references"]
  >["nodes"][number],
  { id: string }
>;

/** Empty when the video is missing or still processing. */
function toStory(raw: RawItem) {
  const video = referenceOf(raw.video);
  const product = referenceOf(raw.product);
  if (!video || !("sources" in video)) return [];
  const files = video.sources
    .filter((source) => source.mimeType === "video/mp4")
    .sort((a, b) => a.height - b.height);
  const large = files.findLast((file) => file.height <= 1280) ?? files[0];
  if (!large) return [];
  return [
    {
      id: raw.id,
      title: text(raw.title) ?? "",
      poster: video.previewImage?.url ?? null,
      /** The smallest file, for the muted card preview. */
      previewUrl: files[0].url,
      videoUrl: large.url,
      product: product && "handle" in product ? product : null,
    },
  ];
}

export type Story = ReturnType<typeof toStory>[number];

function toSection(raw: MetaobjectSection) {
  const heading = text(raw.heading) ?? "";
  const subheading = text(raw.subheading);

  switch (raw.type) {
    case "section_hero":
      return {
        type: "hero" as const,
        id: raw.id,
        slides: [
          toHeroSlide(raw),
          ...nodesOf(raw.slides).filter(having("id")).map(toHeroSlide),
        ],
      };
    case "section_stories":
      return {
        type: "stories" as const,
        id: raw.id,
        heading,
        subheading,
        stories: nodesOf(raw.items).filter(having("id")).flatMap(toStory),
      };
    case "section_collections":
      return {
        type: "collections" as const,
        id: raw.id,
        heading,
        subheading,
        collections: nodesOf(raw.collections).filter(having("handle")),
      };
    case "section_products": {
      const collection = referenceOf(raw.collection);
      if (!collection || !("products" in collection)) return null;
      return {
        type: "products" as const,
        id: raw.id,
        heading,
        subheading,
        ctaLabel: text(raw.ctaLabel),
        collectionHandle: collection.handle,
        products: collection.products.nodes,
      };
    }
    case "section_features":
      return {
        type: "features" as const,
        id: raw.id,
        heading,
        items: nodesOf(raw.items)
          .filter(having("id"))
          .map((item) => ({
            id: item.id,
            title: text(item.title) ?? "",
            body: text(item.body),
            icon: text(item.icon),
          })),
      };
    case "section_faq":
      return {
        type: "faq" as const,
        id: raw.id,
        heading,
        items: nodesOf(raw.items)
          .filter(having("id"))
          .map((item) => ({
            id: item.id,
            question: text(item.question) ?? "",
            answer: text(item.answer) ?? "",
          })),
      };
    default:
      // A section type the storefront does not render yet.
      return null;
  }
}

export type LandingSection = NonNullable<ReturnType<typeof toSection>>;

/** A `landing_page` metaobject with its sections in admin order. */
export async function getLandingPage(handle: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content, cacheTags.collections, cacheTags.products);

  const { data, errors } = await staticStorefrontClient.graphql(
    LANDING_PAGE_QUERY,
    { variables: { handle, productsLimit: SECTION_PRODUCTS_LIMIT } },
  );
  assertNoGraphQLErrors("LandingPage", errors);

  const page = data?.metaobject;
  if (!page) return null;

  const sections = nodesOf(page.sections)
    .filter(having("type"))
    .map(toSection)
    .filter((section) => section !== null);

  return { title: text(page.title), sections };
}
