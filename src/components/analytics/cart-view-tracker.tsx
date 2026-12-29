"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { useCartSettled } from "@/hooks/use-cart-settled";
import { AnalyticsEvent, getAnalytics } from "@/lib/analytics";
import { useCart } from "@/lib/cart";
import { isCartDrawerOpen, onCartDrawerToggle } from "@/lib/cart-drawer";

/**
 * One event each time the cart becomes visible: the drawer opens or /cart
 * mounts. Waits until the cart is settled, so it never reports a guess.
 */
export function CartViewTracker({ visible = true }: { visible?: boolean }) {
  const cart = useCart((state) => state.data);
  const settled = useCartSettled();
  const reported = useRef(false);

  useEffect(() => {
    if (!visible) {
      reported.current = false;
      return;
    }
    if (!settled || reported.current) return;
    reported.current = true;

    getAnalytics()?.publish(AnalyticsEvent.CART_VIEWED, {
      cart:
        cart.id && cart.updatedAt
          ? {
              id: cart.id,
              updatedAt: cart.updatedAt,
              cost: cart.cost,
              lines: {
                nodes: cart.lines.nodes.flatMap((line) =>
                  line.merchandise
                    ? [
                        {
                          id: line.id,
                          quantity: line.quantity,
                          merchandise: {
                            ...line.merchandise,
                            price: line.cost.amountPerQuantity,
                          },
                        },
                      ]
                    : [],
                ),
              },
            }
          : null,
    });
  }, [visible, settled, cart]);

  return null;
}

export function CartDrawerViewTracker() {
  const open = useSyncExternalStore(
    onCartDrawerToggle,
    isCartDrawerOpen,
    () => false,
  );
  return <CartViewTracker visible={open} />;
}
