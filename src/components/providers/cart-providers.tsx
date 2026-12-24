"use client";

import type { ReactNode } from "react";

import { CartProvider } from "@/lib/cart";

/**
 * Without initial data the cart store loads the cart from /api/cart after
 * mount, so the root layout stays a static, prerendered shell. The /cart page
 * (phase 5) seeds its own cart from the server.
 */
export function CartProviders({ children }: { children: ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}
