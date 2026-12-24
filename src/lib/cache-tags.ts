export const cacheTags = {
  products: "products",
  product: (handle: string) => `product:${handle}`,
  collections: "collections",
  collection: (handle: string) => `collection:${handle}`,
  menus: "menus",
  content: "content",
} as const;
