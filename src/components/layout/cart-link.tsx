"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { CART_DRAWER_ID, openCartDrawer } from "@/lib/cart-drawer";
import { cn } from "@/lib/utils";

/** Header cart link with the live line count. Opens the drawer; /cart without JS. */
export function CartLink({ href }: { href: string }) {
  // While loading, the count would cover only the changes made meanwhile.
  const count = useCart((state) =>
    state.loading ? 0 : (state.data.totalQuantity ?? 0),
  );

  return (
    <Link
      href={href}
      // Personalized page and only a fallback: nothing to prefetch.
      prefetch={false}
      aria-controls={CART_DRAWER_ID}
      aria-haspopup="dialog"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openCartDrawer();
      }}
      aria-label={
        count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"
      }
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon-lg" }),
        "relative rounded-full",
      )}
    >
      <ShoppingBag className="size-5" />
      {count > 0 ? (
        <span
          aria-hidden
          className="bg-primary text-primary-foreground absolute top-1 right-1 flex size-4.5 items-center justify-center rounded-full text-[0.625rem] font-bold tabular-nums"
        >
          {count > 99 ? "99" : count}
        </span>
      ) : null}
    </Link>
  );
}
