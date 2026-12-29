"use client";

import { X } from "lucide-react";

import { CartDrawerViewTracker } from "@/components/analytics/cart-view-tracker";
import { CartErrorBanner } from "@/components/cart/cart-errors";
import { CartLines } from "@/components/cart/cart-lines";
import { CartRewards } from "@/components/cart/cart-rewards";
import { CartSuggestions } from "@/components/cart/cart-suggestions";
import { CartSummary } from "@/components/cart/cart-summary";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { CART_DRAWER_ID, closeCartDrawer } from "@/lib/cart-drawer";

const TITLE_ID = `${CART_DRAWER_ID}-title`;

/**
 * Rendered once in the root layout. `showModal()` gives focus containment,
 * Escape and focus return; shell and animation live in globals.css.
 */
export function CartDrawer() {
  const isEmpty = useCart((state) => state.data.lines.nodes.length === 0);

  return (
    <dialog
      id={CART_DRAWER_ID}
      aria-labelledby={TITLE_ID}
      closedby="any"
      className="bg-background text-foreground"
    >
      <div
        data-cart-region
        tabIndex={-1}
        className="flex h-full flex-col outline-none"
      >
        <CartDrawerViewTracker />
        <div className="flex flex-col gap-3 px-6 pt-5 pb-3">
          <div className="flex items-center justify-between gap-4">
            <h2 id={TITLE_ID} className="text-2xl font-extrabold">
              Cart
            </h2>
            <Button
              variant="ghost"
              size="icon-lg"
              className="rounded-full"
              aria-label="Close cart"
              onClick={closeCartDrawer}
            >
              <X aria-hidden="true" className="size-5" />
            </Button>
          </div>
          <CartErrorBanner />
          <CartRewards />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
          <CartLines />
          <CartSuggestions />
        </div>
        {isEmpty ? null : (
          <div className="border-border border-t px-6 py-5">
            <CartSummary />
          </div>
        )}
      </div>
    </dialog>
  );
}
