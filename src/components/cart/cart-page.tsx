"use client";

import type { ComponentProps } from "react";

import { CartViewTracker } from "@/components/analytics/cart-view-tracker";
import { CartErrorBanner } from "@/components/cart/cart-errors";
import { CartLines } from "@/components/cart/cart-lines";
import { CartRewards } from "@/components/cart/cart-rewards";
import { CartSuggestions } from "@/components/cart/cart-suggestions";
import { CartSummary } from "@/components/cart/cart-summary";
import { CartProvider, useCart } from "@/lib/cart";

type CartInitialData = ComponentProps<typeof CartProvider>["initialData"];

/**
 * The server HTML shows the cart read for this request. Once the layout's
 * cart store has loaded, the page switches to it, so the page, the drawer and
 * the header share one state and a restored page never shows an old cart.
 */
export function CartPage({ initialData }: { initialData: CartInitialData }) {
  const sharedLoading = useCart((state) => state.loading);

  if (!sharedLoading)
    return (
      <>
        <CartViewTracker />
        <CartPageContents />
      </>
    );
  return (
    <CartProvider initialData={initialData}>
      <CartPageContents />
    </CartProvider>
  );
}

function CartPageContents() {
  const isEmpty = useCart((state) => state.data.lines.nodes.length === 0);

  return (
    <div data-cart-region tabIndex={-1} className="mt-8 outline-none">
      <CartErrorBanner />
      {isEmpty ? (
        <CartLines />
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
          <div className="flex min-w-0 flex-col gap-3">
            <CartRewards />
            <CartLines />
            <CartSuggestions />
          </div>
          <section
            aria-label="Order summary"
            className="bg-secondary/60 rounded-card h-fit p-6 lg:sticky lg:top-28"
          >
            <CartSummary />
          </section>
        </div>
      )}
    </div>
  );
}
