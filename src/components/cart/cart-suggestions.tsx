"use client";

import { getStandardRoute } from "@shopify/hydrogen";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { useCartRewards } from "@/components/cart/cart-rewards-provider";
import { Button } from "@/components/ui/button";
import { useCart, useCartForm } from "@/lib/cart";
import { closeCartDrawer, keepFocusInCart } from "@/lib/cart-drawer";
import { isRewardGift } from "@/lib/cart-rewards";
import type { CartSuggestion } from "@/lib/catalog/recommendations";
import { formatPrice } from "@/lib/money";
import { routeTemplates } from "@/lib/route-templates";

const MAX_SUGGESTIONS = 2;

/** Shared by the drawer and /cart, and kept between openings. */
const requests = new Map<string, Promise<CartSuggestion[]>>();

function loadSuggestions(handle: string) {
  let request = requests.get(handle);
  if (!request) {
    request = fetch(`/api/products/${encodeURIComponent(handle)}/pairs`).then(
      (response) => {
        if (!response.ok) throw new Error(`Suggestions: ${response.status}`);
        return response.json() as Promise<CartSuggestion[]>;
      },
    );
    requests.set(handle, request);
    request.catch(() => requests.delete(handle));
  }
  return request;
}

/** Products that go with the one added last. */
export function CartSuggestions() {
  const rewards = useCartRewards();
  const lines = useCart((state) => state.data.lines.nodes);
  const [suggestions, setSuggestions] = useState<CartSuggestion[]>([]);
  const headingId = useId();

  // Shopify returns the newest line first.
  const handle = lines.find((line) => !isRewardGift(line, rewards))?.merchandise
    ?.product.handle;

  useEffect(() => {
    if (!handle) return;
    let current = true;
    loadSuggestions(handle).then(
      (items) => {
        if (current) setSuggestions(items);
      },
      () => {
        // An extra: without it the cart works the same.
      },
    );
    return () => {
      current = false;
    };
  }, [handle]);

  const inCart = new Set(lines.map((line) => line.merchandise?.product.handle));
  const visible = suggestions
    .filter((item) => !inCart.has(item.handle))
    .slice(0, MAX_SUGGESTIONS);
  if (!handle || visible.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="border-border border-t pt-5 pb-1"
    >
      <h3 id={headingId} className="text-base font-bold">
        Goes well with your cart
      </h3>
      <ul className="mt-3 flex flex-col gap-3">
        {visible.map((item) => (
          <SuggestionItem key={item.handle} item={item} />
        ))}
      </ul>
    </section>
  );
}

/**
 * Adds the shown variant right away: an options dialog would open under the
 * modal drawer. Other variants are a click away on the product page.
 */
function SuggestionItem({ item }: { item: CartSuggestion }) {
  const { formProps, register } = useCartForm();

  return (
    <li className="bg-secondary/60 flex items-center gap-3 rounded-2xl p-3">
      <div className="bg-secondary relative size-14 shrink-0 overflow-hidden rounded-xl">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt=""
            fill
            sizes="56px"
            className="object-cover"
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 text-sm">
        <Link
          href={getStandardRoute(routeTemplates, "product", {
            productHandle: item.handle,
          })}
          onClick={closeCartDrawer}
          className="block leading-snug font-bold underline-offset-4 hover:underline"
        >
          {item.title}
        </Link>
        <p className="text-muted-foreground mt-0.5">
          {item.variantTitle ? `${item.variantTitle} · ` : null}
          <span className="text-foreground font-semibold">
            {formatPrice(item.price)}
          </span>
        </p>
      </div>
      <form {...formProps({ afterSubmit: keepFocusInCart })}>
        <input
          type="hidden"
          {...register("merchandiseId", { value: item.variantId })}
        />
        <input type="hidden" {...register("quantity", { value: 1 })} />
        <Button
          type="submit"
          variant="outline"
          size="pill"
          aria-label={`Add ${item.title} to cart`}
          {...register("add")}
        >
          Add
        </Button>
      </form>
    </li>
  );
}
