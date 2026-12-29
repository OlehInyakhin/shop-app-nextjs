"use client";

import { useCart } from "@/lib/cart";

/** True while no cart change or reload is in flight. */
export function useCartSettled() {
  return useCart(
    (state) =>
      !state.loading &&
      !state.revalidating &&
      !state.pending.cost &&
      state.pending.lines.size === 0 &&
      state.pending.discountCodes.size === 0,
  );
}
