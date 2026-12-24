"use client";

import { createCartComponents } from "@shopify/hydrogen/react";

import type { cartHandlers } from "@/lib/cart-handlers";

// Typed cart bindings (hydrogen-cart-ui skill). Requests go to /api/cart,
// served by the cart handlers in proxy.ts.
export const {
  CartProvider,
  useCart,
  useSuspenseCart,
  useOptionalCart,
  useCartActions,
  useCartForm,
} = createCartComponents<typeof cartHandlers>();
