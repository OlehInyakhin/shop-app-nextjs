"use client";

import { useEffect, useReducer, useRef } from "react";

import { useCartRewards } from "@/components/cart/cart-rewards-provider";
import { useCart } from "@/lib/cart";
import { nextGiftChange } from "@/lib/cart-rewards";

const ACTIONS_RETRY_MS = 500;

/**
 * Adds, swaps and removes the free gift as the cart value changes
 * (hydrogen-cart-ui skill, "Code-driven cart changes"). Rendered once in the
 * layout. The price comes from automatic discounts in Shopify, so checkout is
 * right even if this never runs.
 */
export function CartGiftSync() {
  const rewards = useCartRewards();
  const lines = useCart((state) => state.data.lines.nodes);
  // Only a settled cart: otherwise the rule would react to its own change.
  const settled = useCart(
    (state) =>
      !!state.data.id &&
      !state.loading &&
      !state.revalidating &&
      !state.pending.cost &&
      state.pending.lines.size === 0 &&
      state.pending.discountCodes.size === 0,
  );
  const [check, recheck] = useReducer((count: number) => count + 1, 0);
  const busy = useRef(false);
  const attempts = useRef(new Set<string>());

  useEffect(() => {
    if (!settled || busy.current) return;

    const change = nextGiftChange(lines, rewards);
    if (!change) {
      attempts.current.clear();
      return;
    }
    // Tried at this cart value already (sold out, not discounted): leave it.
    if (attempts.current.has(change.key)) return;

    const updateCart = window.Shopify?.actions?.updateCart;
    if (!updateCart || updateCart.isDefault()) {
      // The Standard Actions script is async and not connected yet.
      const timer = setTimeout(recheck, ACTIONS_RETRY_MS);
      return () => clearTimeout(timer);
    }

    attempts.current.add(change.key);
    busy.current = true;
    updateCart({ lines: [change.line] })
      .catch(() => {
        // The cart store reports the failure in `errors`.
      })
      .finally(() => {
        busy.current = false;
        recheck();
      });
  }, [settled, lines, rewards, check]);

  return null;
}
