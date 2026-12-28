"use client";

import { ProductView } from "@shopify/hydrogen/react";
import Image from "next/image";
import { useRef, useState, type ReactElement } from "react";

import { AddToCart } from "@/components/product/add-to-cart";
import { ProductProvider, useProduct } from "@/components/product/product-form";
import { ProductPrice } from "@/components/product/product-price";
import { VariantSelector } from "@/components/product/variant-selector";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartForm } from "@/lib/cart";
import { openCartDrawer } from "@/lib/cart-drawer";
import type { ProductFormData } from "@/lib/catalog/products";

const buttonClass = "h-10 w-full";

interface QuickAddProps {
  handle: string;
  title: string;
  /** Set when the product has a single variant: it is added right away. */
  variantId: string | null;
}

export function QuickAdd({ handle, title, variantId }: QuickAddProps) {
  return variantId ? (
    <AddSingleVariant title={title} variantId={variantId} />
  ) : (
    <QuickAddDialog
      handle={handle}
      title={title}
      trigger={
        <Button
          variant="outline"
          size="pill"
          className={buttonClass}
          aria-label={`Choose options for ${title}`}
        >
          Choose options
        </Button>
      }
    />
  );
}

function AddSingleVariant({
  title,
  variantId,
}: {
  title: string;
  variantId: string;
}) {
  const { formProps, register } = useCartForm();

  return (
    <form {...formProps({ afterSubmit: openCartDrawer })}>
      <input
        type="hidden"
        {...register("merchandiseId", { value: variantId })}
      />
      <input type="hidden" {...register("quantity", { value: 1 })} />
      <Button
        type="submit"
        variant="outline"
        size="pill"
        className={buttonClass}
        aria-label={`Add ${title} to cart`}
        {...register("add")}
      >
        Add to cart
      </Button>
    </form>
  );
}

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; product: ProductFormData };

/** Product details and options in a dialog, without leaving the page. */
export function QuickAddDialog({
  handle,
  title,
  trigger,
  initialOptions = [],
}: {
  handle: string;
  title: string;
  /** The button that opens the dialog. */
  trigger: ReactElement;
  initialOptions?: { name: string; value: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const latestRequest = useRef(0);

  async function load(options: { name: string; value: string }[]) {
    const request = ++latestRequest.current;
    const search = new URLSearchParams(
      options.map(({ name, value }) => [name, value]),
    );
    let next: LoadState = { status: "error" };
    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(handle)}?${search}`,
      );
      if (response.ok) {
        next = {
          status: "ready",
          product: (await response.json()) as ProductFormData,
        };
      }
    } catch {
      // Offline or aborted: the error state offers a retry.
    }
    if (request === latestRequest.current) setState(next);
  }

  function retry() {
    setState({ status: "loading" });
    void load(initialOptions);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) retry();
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="rounded-card max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 text-base sm:max-w-xl">
        <DialogTitle className="pr-8 text-2xl leading-tight font-extrabold">
          {title}
        </DialogTitle>
        {state.status === "ready" ? (
          <ProductView context="dialog" product={state.product}>
            <ProductProvider
              product={state.product}
              onSelect={(result) => void load(result.selectedOptions)}
            >
              <QuickAddForm
                product={state.product}
                onAdded={() => {
                  setOpen(false);
                  openCartDrawer();
                }}
              />
            </ProductProvider>
          </ProductView>
        ) : state.status === "error" ? (
          <div role="alert" className="flex flex-col items-start gap-4">
            <p>We could not load this product.</p>
            <Button size="pill" onClick={retry}>
              Try again
            </Button>
          </div>
        ) : (
          <div role="status" className="grid gap-6 sm:grid-cols-[10rem_1fr]">
            <span className="sr-only">Loading options…</span>
            <Skeleton className="aspect-square w-40 rounded-2xl" />
            <div className="flex flex-col gap-4">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-11 w-full rounded-full" />
              <Skeleton className="h-12 w-full rounded-full" />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function QuickAddForm({
  product,
  onAdded,
}: {
  product: ProductFormData;
  onAdded: () => void;
}) {
  const { selectedVariant } = useProduct();
  const image = selectedVariant?.image ?? product.featuredImage;

  return (
    <div className="grid gap-6 sm:grid-cols-[10rem_1fr]">
      <div className="bg-secondary relative aspect-square w-40 overflow-hidden rounded-2xl">
        {image ? (
          <Image
            src={image.url}
            alt={image.altText || product.title}
            fill
            sizes="160px"
            className="object-cover"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <ProductPrice product={product} variant={selectedVariant} />
        <VariantSelector product={product} />
        <AddToCart product={product} onAdded={onAdded} />
      </div>
    </div>
  );
}
