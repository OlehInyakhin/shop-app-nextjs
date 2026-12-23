export const shopifyTags = {
  collections: "collections",
  products: "products",
  collection: (handle: string) => `collection:${handle}`,
  product: (handle: string) => `product:${handle}`,
} as const;
