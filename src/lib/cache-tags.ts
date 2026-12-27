/**
 * `products` marks lists that contain products (collections, home, handles);
 * a product page carries only `product:{handle}`. A product change therefore
 * refreshes that page and the lists, not every product page.
 */
export const cacheTags = {
  products: "products",
  product: (handle: string) => `product:${handle}`,
  collections: "collections",
  collection: (handle: string) => `collection:${handle}`,
  menus: "menus",
  content: "content",
} as const;
