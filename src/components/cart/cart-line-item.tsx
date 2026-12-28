"use client";

import { getStandardRoute, type CartLine } from "@shopify/hydrogen";
import { Gift, Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId } from "react";

import { errorMessages } from "@/components/cart/cart-errors";
import { useCartRewards } from "@/components/cart/cart-rewards-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart, useCartForm } from "@/lib/cart";
import { closeCartDrawer, keepFocusInCart } from "@/lib/cart-drawer";
import { isFree, isRewardGift } from "@/lib/cart-rewards";
import { formatPrice, isDiscounted } from "@/lib/money";
import { routeTemplates } from "@/lib/route-templates";
import { cn } from "@/lib/utils";

/** Options worth showing: single-variant products have only "Default Title". */
function visibleOptions(line: CartLine) {
  return (line.merchandise?.selectedOptions ?? []).filter(
    ({ value }) => value !== "Default Title",
  );
}

export function CartLineItem({ line }: { line: CartLine }) {
  const { merchandise } = line;
  const rewards = useCartRewards();
  const pending = useCart((state) => state.pending.lines.has(line.id));
  const errors = useCart((state) => state.errors.lines.get(line.id));
  const errorId = useId();
  const messages = errorMessages(errors);

  if (!merchandise) return <CartLineSkeleton />;

  const { product, image } = merchandise;
  const options = visibleOptions(line);
  const { subtotalAmount, totalAmount } = line.cost;
  // Added and removed by CartGiftSync; gifts have no product page. One that
  // is charged for keeps its controls, so it can be removed without JS.
  const isGift = isRewardGift(line, rewards);
  const isFreeGift = isGift && isFree(line);

  return (
    <li className="flex gap-4 py-5">
      <div className="bg-secondary relative size-22 shrink-0 overflow-hidden rounded-2xl sm:size-24">
        {image ? (
          <Image
            src={image.url}
            alt=""
            fill
            sizes="96px"
            className="object-cover"
          />
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-base leading-snug font-bold">
              {product.handle && !isGift ? (
                <Link
                  href={getStandardRoute(routeTemplates, "product", {
                    productHandle: product.handle,
                  })}
                  onClick={closeCartDrawer}
                  className="underline-offset-4 hover:underline"
                >
                  {product.title}
                </Link>
              ) : (
                product.title
              )}
            </h3>
            {options.length > 0 ? (
              <p className="text-muted-foreground mt-0.5 text-sm">
                {options.map(({ value }) => value).join(" · ")}
              </p>
            ) : null}
          </div>
          <p
            className={cn(
              "text-right text-sm font-semibold tabular-nums transition-opacity",
              pending && "opacity-40",
            )}
          >
            {isFreeGift ? "Free" : formatPrice(totalAmount)}
            {isDiscounted(totalAmount, subtotalAmount) ? (
              <s className="text-muted-foreground block font-normal">
                <span className="sr-only">Before discount </span>
                {formatPrice(subtotalAmount)}
              </s>
            ) : null}
          </p>
        </div>

        {isFreeGift ? (
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Gift aria-hidden="true" className="size-4" />
            Gift with your order
          </p>
        ) : (
          <LineQuantity
            line={line}
            title={product.title}
            pending={pending}
            errorId={messages.length > 0 ? errorId : undefined}
          />
        )}

        {messages.length > 0 ? (
          <p id={errorId} role="alert" className="text-destructive text-sm">
            {messages.join(" ")}
          </p>
        ) : null}
      </div>
    </li>
  );
}

const stepButton =
  "hover:bg-secondary focus-visible:ring-ring flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 disabled:opacity-40";

/** One form per line, so it also works as a plain POST without JavaScript. */
function LineQuantity({
  line,
  title,
  pending,
  errorId,
}: {
  line: CartLine;
  title: string;
  pending: boolean;
  errorId: string | undefined;
}) {
  const { formProps, register } = useCartForm();
  // The server has not created this line yet: nothing to change.
  const unsaved = line.id.startsWith("optimistic:");

  return (
    <form
      {...formProps({
        afterSubmit: (event) => {
          const submitter = event.nativeEvent.submitter;
          const removes =
            submitter instanceof HTMLButtonElement &&
            (submitter.value === "remove" ||
              (submitter.value === "decrease" && line.quantity <= 1));
          if (removes) keepFocusInCart(event);
        },
      })}
      className="flex items-center justify-between gap-3"
    >
      <button {...register("set")} disabled={unsaved} />
      <input type="hidden" {...register("lineId", { value: line.id })} />
      <div className="border-border flex h-10 items-center rounded-full border">
        <button
          type="submit"
          {...register("decrease")}
          disabled={unsaved}
          aria-label={`Decrease quantity of ${title}`}
          className={stepButton}
        >
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <input
          {...register("quantity", { value: line.quantity, interactive: true })}
          disabled={unsaved}
          aria-label={`Quantity of ${title}`}
          aria-invalid={errorId ? true : undefined}
          aria-describedby={errorId}
          className={cn(
            "focus-visible:ring-ring w-9 rounded-md bg-transparent text-center text-sm font-semibold tabular-nums transition-opacity outline-none focus-visible:ring-2",
            pending && "opacity-40",
          )}
        />
        <button
          type="submit"
          {...register("increase")}
          disabled={unsaved}
          aria-label={`Increase quantity of ${title}`}
          className={stepButton}
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </div>
      <button
        type="submit"
        {...register("remove")}
        disabled={unsaved}
        aria-label={`Remove ${title}`}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-md text-sm underline underline-offset-4 outline-none focus-visible:ring-2 disabled:opacity-40"
      >
        Remove
      </button>
    </form>
  );
}

export function CartLineSkeleton() {
  return (
    <li className="flex gap-4 py-5" aria-hidden="true">
      <Skeleton className="size-22 shrink-0 rounded-2xl sm:size-24" />
      <div className="flex flex-1 flex-col gap-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-10 w-28 rounded-full" />
      </div>
    </li>
  );
}
