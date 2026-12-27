"use client";

import { canAddToCart } from "@shopify/hydrogen";
import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";

import { useProductForm } from "@/components/product/product-form";
import { Button } from "@/components/ui/button";
import type { ProductFormData } from "@/lib/catalog/products";

const MAX_QUANTITY = 99;

interface AddToCartProps {
  product: ProductFormData;
  /** Runs once Shopify has answered; a failed request keeps the form as is. */
  onAdded: () => void;
}

export function AddToCart({ product, onAdded }: AddToCartProps) {
  const { options, selectedVariant, register, formProps, pending, errors } =
    useProductForm();
  const quantityId = useId();
  const [quantity, setQuantity] = useState(1);
  const addable = canAddToCart(product, options);

  const label = addable
    ? "Add to cart"
    : !selectedVariant
      ? "Select options"
      : "Sold out";

  const messages = [
    ...errors.userErrors.map((error) => error.message),
    ...errors.warnings.map((warning) => warning.message),
    ...errors.networkErrors.map(
      () => "We couldn't update your cart. Please try again.",
    ),
  ];

  return (
    <form
      {...formProps({ afterSubmit: onAdded })}
      className="flex flex-col gap-3"
    >
      <input type="hidden" {...register("merchandiseId", {})} />
      <div className="flex gap-3">
        <div className="border-border flex h-12 items-center rounded-full border">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="hover:bg-secondary flex size-12 items-center justify-center rounded-full disabled:opacity-40"
          >
            <Minus className="size-4" />
          </button>
          <label htmlFor={quantityId} className="sr-only">
            Quantity
          </label>
          <input
            id={quantityId}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_QUANTITY}
            {...register("quantity", { value: quantity })}
            onChange={(event) => {
              const next = Math.trunc(Number(event.target.value));
              if (Number.isFinite(next)) {
                setQuantity(Math.min(MAX_QUANTITY, Math.max(1, next)));
              }
            }}
            className="w-10 [appearance:textfield] bg-transparent text-center font-semibold tabular-nums outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={quantity >= MAX_QUANTITY}
            onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
            className="hover:bg-secondary flex size-12 items-center justify-center rounded-full disabled:opacity-40"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <Button
          size="lg"
          {...register("addToCart", {})}
          disabled={!addable || pending}
          aria-busy={pending || undefined}
          className="h-12 flex-1 rounded-full text-base"
        >
          {pending ? "Adding…" : label}
        </Button>
      </div>
      <div aria-live="polite" className="text-sm">
        {messages.length > 0 ? (
          <ul className="text-destructive flex flex-col gap-1">
            {messages.map((message, index) => (
              <li key={index}>{message}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </form>
  );
}
