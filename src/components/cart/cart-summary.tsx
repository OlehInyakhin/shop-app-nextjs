"use client";

import { CartDiscounts } from "@/components/cart/cart-discounts";
import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Discount codes, total and checkout. Hidden while the cart is empty. */
export function CartSummary() {
  const isEmpty = useCart((state) => state.data.lines.nodes.length === 0);
  const total = useCart((state) => state.data.cost?.totalAmount);
  const checkoutUrl = useCart((state) => state.data.checkoutUrl);
  // Amounts come from Shopify only: show the last ones dimmed meanwhile.
  const stale = useCart(
    (state) => state.loading || state.revalidating || !!state.pending.cost,
  );

  if (isEmpty) return null;

  return (
    <div className="flex flex-col gap-5">
      <CartDiscounts />
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-base font-bold">Total</p>
        <p
          className={cn(
            "text-2xl font-extrabold tabular-nums transition-opacity",
            stale && "opacity-40",
          )}
        >
          {total ? formatPrice(total) : "—"}
        </p>
      </div>
      {checkoutUrl ? (
        <a
          href={checkoutUrl}
          aria-disabled={stale || undefined}
          // Leaving now could drop the change that is still being saved.
          onClick={(event) => {
            if (stale) event.preventDefault();
          }}
          className={cn(
            buttonVariants({ size: "pill" }),
            "h-12 w-full text-base",
          )}
        >
          {stale ? "Updating…" : "Checkout"}
        </a>
      ) : null}
      <p className="text-muted-foreground text-center text-sm">
        Shipping and taxes are calculated at checkout.
      </p>
    </div>
  );
}
