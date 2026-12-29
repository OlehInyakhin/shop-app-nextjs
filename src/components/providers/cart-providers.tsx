"use client";

import type { ReactNode } from "react";

import { CartTracker } from "@/components/analytics/analytics-tracker";
import { CartGiftSync } from "@/components/cart/cart-gift-sync";
import { CartRewardsProvider } from "@/components/cart/cart-rewards-provider";
import { CartProvider } from "@/lib/cart";
import type { CartReward } from "@/lib/cart-rewards";

/**
 * Without initial data the cart store loads the cart from /api/cart after
 * mount, so the root layout stays a static, prerendered shell. The /cart page
 * renders its own server cart until this store is ready.
 */
export function CartProviders({
  rewards,
  children,
}: {
  rewards: CartReward[];
  children: ReactNode;
}) {
  return (
    <CartRewardsProvider rewards={rewards}>
      <CartProvider>
        {children}
        <CartGiftSync />
        <CartTracker />
      </CartProvider>
    </CartRewardsProvider>
  );
}
