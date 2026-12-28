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
import { loadQuizCoffees } from "@/lib/catalog/quiz";
import { promoDeadline, type PromoSchedule } from "@/lib/countdown";
import { site } from "@/lib/site";
import { staticStorefrontClient } from "@/lib/storefront-static";

const SECTION_PRODUCTS_LIMIT = 4;

const SECTION_ITEM_FRAGMENT = gql(`
  fragment SectionItemFields on Metaobject {
    id
    fields {
      key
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
`);

const HERO_SLIDE_FRAGMENT = gql(
  `
  fragment HeroSlideFields on Metaobject {
    id
    fields {
      key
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
`,
  [IMAGE_FRAGMENT],
);

// One flat selection for every section type (see scripts/seed/content.json):
// text comes as key/value `fields`, references get an alias each and are null
// when a type lacks them.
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
      fields {
        key
        value
      }
      sections: field(key: "sections") {
        references(first: 20) {
          nodes {
            ... on Metaobject {
              id
              type
              fields {
                key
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
                      ...HeroSlideFields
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
                      ...SectionItemFields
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
  [
    IMAGE_FRAGMENT,
    COLLECTION_CARD_FRAGMENT,
    PRODUCT_CARD_FRAGMENT,
    HERO_SLIDE_FRAGMENT,
    SECTION_ITEM_FRAGMENT,
  ],
);

// The looks of one `section_looks`. A query of its own: together with the page
// query it exceeds TypeScript's recursion limit in the gql() types.
const LOOKS_QUERY = gql(
  `
  query Looks($id: ID!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    metaobject(id: $id) {
      items: field(key: "items") {
        references(first: 6) {
          nodes {
            ... on Metaobject {
              id
              fields {
                key
                value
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
              points: field(key: "points") {
                references(first: 6) {
                  nodes {
                    ... on Metaobject {
                      id
                      fields {
                        key
                        value
                      }
                      variant: field(key: "variant") {
                        reference {
                          ... on ProductVariant {
                            selectedOptions {
                              name
                              value
                            }
                            price {
                              amount
                              currencyCode
                            }
                            product {
                              handle
                              title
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
  [IMAGE_FRAGMENT],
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

function text(
  { fields }: { fields: Array<{ key: string; value: string | null }> },
  key: string,
) {
  return fields.find((field) => field.key === key)?.value?.trim() || null;
}

/** A `list.single_line_text_field` value, without repeats. */
function textList(raw: Parameters<typeof text>[0], key: string) {
  const value = text(raw, key);
  return value ? [...new Set(JSON.parse(value) as string[])] : [];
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
  "id" | "fields" | "ctaCollection" | "image"
>;

function toHeroSlide(raw: RawHeroSlide) {
  const cta = referenceOf(raw.ctaCollection);
  const media = referenceOf(raw.image);
  return {
    id: raw.id,
    heading: text(raw, "heading") ?? "",
    subheading: text(raw, "subheading"),
    ctaLabel: text(raw, "cta_label"),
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
      title: text(raw, "title") ?? "",
      poster: video.previewImage?.url ?? null,
      /** The smallest file, for the muted card preview. */
      previewUrl: files[0].url,
      videoUrl: large.url,
      product: product && "handle" in product ? product : null,
    },
  ];
}

export type Story = ReturnType<typeof toStory>[number];

type RawLook = Extract<
  NonNullable<
    NonNullable<
      NonNullable<
        StorefrontApi.ResultOf<typeof LOOKS_QUERY>["metaobject"]
      >["items"]
    >["references"]
  >["nodes"][number],
  { id: string }
>;

/** Empty without a photo; points without a published product are dropped. */
function toLook(raw: RawLook) {
  const media = referenceOf(raw.image);
  const image = media && "image" in media ? media.image : null;
  if (!image) return [];
  return [
    {
      id: raw.id,
      title: text(raw, "title") ?? "",
      image,
      points: nodesOf(raw.points)
        .filter(having("id"))
        .flatMap((point) => {
          const variant = referenceOf(point.variant);
          if (!variant || !("product" in variant)) return [];
          return [
            {
              id: point.id,
              /** Percent of the whole photo. */
              x: Number(text(point, "pos_x") ?? 50),
              y: Number(text(point, "pos_y") ?? 50),
              handle: variant.product.handle,
              title: variant.product.title,
              options: variant.selectedOptions,
              price: variant.price,
            },
          ];
        }),
    },
  ];
}

export type Look = ReturnType<typeof toLook>[number];

async function loadLooks(sectionId: string) {
  const { data, errors } = await staticStorefrontClient.graphql(LOOKS_QUERY, {
    variables: { id: sectionId },
  });
  assertNoGraphQLErrors("Looks", errors);
  return nodesOf(data?.metaobject?.items).filter(having("id")).flatMap(toLook);
}

const DAILY_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function toSchedule(raw: MetaobjectSection): PromoSchedule {
  const dailyTime = text(raw, "daily_time");
  return {
    mode: text(raw, "mode") === "daily" ? "daily" : "dates",
    startsAt: text(raw, "starts_at"),
    endsAt: text(raw, "ends_at"),
    // Midnight unless the owner set a valid time.
    dailyTime: dailyTime && DAILY_TIME.test(dailyTime) ? dailyTime : "00:00",
  };
}

async function toSection(raw: MetaobjectSection) {
  const heading = text(raw, "heading") ?? "";
  const subheading = text(raw, "subheading");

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
        ctaLabel: text(raw, "cta_label"),
        collectionHandle: collection.handle,
        products: collection.products.nodes,
      };
    }
    case "section_marquee":
      return {
        type: "marquee" as const,
        id: raw.id,
        heading,
        messages: textList(raw, "messages"),
      };
    case "section_looks":
      return {
        type: "looks" as const,
        id: raw.id,
        heading,
        subheading,
        looks: await loadLooks(raw.id),
      };
    case "section_quiz": {
      const collection = referenceOf(raw.collection);
      if (!collection || !("handle" in collection)) return null;
      return {
        type: "quiz" as const,
        id: raw.id,
        heading,
        subheading,
        coffees: await loadQuizCoffees(collection.handle),
      };
    }
    case "section_promo": {
      const schedule = toSchedule(raw);
      // Runs inside "use cache": a promo that starts shows up within an hour,
      // and the end is exact because the browser hides the banner itself.
      if (promoDeadline(schedule, Date.now(), site.timeZone) === null)
        return null;
      const cta = referenceOf(raw.ctaCollection);
      return {
        type: "promo" as const,
        id: raw.id,
        heading,
        subheading,
        code: text(raw, "code"),
        ctaLabel: text(raw, "cta_label"),
        ctaCollectionHandle: cta && "handle" in cta ? cta.handle : null,
        schedule,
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
            title: text(item, "title") ?? "",
            body: text(item, "body"),
            icon: text(item, "icon"),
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
            question: text(item, "question") ?? "",
            answer: text(item, "answer") ?? "",
          })),
      };
    default:
      // A section type the storefront does not render yet.
      return null;
  }
}

export type LandingSection = NonNullable<Awaited<ReturnType<typeof toSection>>>;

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

  const sections = await Promise.all(
    nodesOf(page.sections).filter(having("type")).map(toSection),
  );

  return {
    title: text(page, "title"),
    sections: sections.filter((section) => section !== null),
  };
}
