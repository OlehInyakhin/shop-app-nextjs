/** Tag of free cart-tier gifts: added by the cart, never sold or listed. */
export const GIFT_TAG = "gift";
export const GIFT_PRODUCT_TYPE = "Gift";

export function isGift(product: { tags: string[] }) {
  return product.tags.includes(GIFT_TAG);
}
