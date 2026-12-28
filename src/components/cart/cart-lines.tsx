"use client";

import { getStandardRoute } from "@shopify/hydrogen";
import Link from "next/link";

import {
  CartLineItem,
  CartLineSkeleton,
} from "@/components/cart/cart-line-item";
import { useCartRewards } from "@/components/cart/cart-rewards-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { closeCartDrawer } from "@/lib/cart-drawer";
import { isRewardGift } from "@/lib/cart-rewards";
import { routeTemplates } from "@/lib/route-templates";
import { cn } from "@/lib/utils";

/** Line items with their loading and empty states (drawer and /cart). */
export function CartLines() {
  const lines = useCart((state) => state.data.lines.nodes);
  const rewards = useCartRewards();
  const loading = useCart((state) => state.loading);
  // The first add has no line to show until Shopify answers.
  const adding = useCart((state) => state.pending.cost ?? false);

  if (lines.length === 0) {
    if (loading || adding) return <CartLinesSkeleton />;
    return (
      <EmptyState
        title="Your cart is empty"
        description="Good coffee and a mug to go with it are a click away."
      >
        <Link
          href={getStandardRoute(routeTemplates, "collection", {
            collectionHandle: "all",
          })}
          onClick={closeCartDrawer}
          className={cn(buttonVariants({ size: "pill" }))}
        >
          Shop all
        </Link>
      </EmptyState>
    );
  }

  // The free gift goes last, after what the shopper picked.
  const gifts = lines.filter((line) => isRewardGift(line, rewards));
  const ordered = [...lines.filter((line) => !gifts.includes(line)), ...gifts];

  return (
    <>
      <ul className="divide-border divide-y">
        {ordered.map((line) => (
          <CartLineItem key={line.id} line={line} />
        ))}
      </ul>
      {loading ? (
        <p role="status" className="text-muted-foreground text-sm">
          Loading the rest of your cart…
        </p>
      ) : null}
    </>
  );
}

export function CartLinesSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading cart…</span>
      <ul className="divide-border divide-y">
        <CartLineSkeleton />
        <CartLineSkeleton />
      </ul>
    </div>
  );
}
