"use client";

import { createContext, use, type ReactNode } from "react";

import type { CartReward } from "@/lib/cart-rewards";

const CartRewardsContext = createContext<CartReward[]>([]);

export function CartRewardsProvider({
  rewards,
  children,
}: {
  rewards: CartReward[];
  children: ReactNode;
}) {
  return <CartRewardsContext value={rewards}>{children}</CartRewardsContext>;
}

/** Cart value rewards, lowest threshold first. */
export function useCartRewards() {
  return use(CartRewardsContext);
}
