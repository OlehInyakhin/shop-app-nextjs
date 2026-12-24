"use client";

import {
  buildProductSelectionSearchParams,
  canAddToCart,
  getStandardRoute,
  type SelectedOption,
} from "@shopify/hydrogen";
import { createProductComponents, ProductView } from "@shopify/hydrogen/react";
import { Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { RatingStars } from "@/components/shared/rating-stars";
import { Button } from "@/components/ui/button";
import type { ProductDetail } from "@/lib/catalog/products";
import { formatPrice } from "@/lib/money";
import { routeTemplates } from "@/lib/route-templates";
import { parseCount, parseRating } from "@/lib/reviews";
import { cn } from "@/lib/utils";

const { ProductProvider, useProduct, useProductForm } =
  createProductComponents<ProductDetail>();

type SearchParamsBase = URLSearchParams | ReturnType<typeof useSearchParams>;

function variantUrl(
  product: Pick<ProductDetail, "handle" | "options">,
  selectedOptions: SelectedOption[],
  handle = product.handle,
  base: SearchParamsBase = new URLSearchParams(),
) {
  const params = buildProductSelectionSearchParams({
    selectedOptions,
    optionNames: product.options.map((option) => option.name),
    base: new URLSearchParams(base),
  });
  const path = getStandardRoute(routeTemplates, "product", {
    productHandle: handle,
  });
  const query = params.toString();
  return `${path}${query ? `?${query}` : ""}`;
}

// Combined listings remount the page on a handle change: keep focus on the
// activated value across that remount (hydrogen-variant-form, Next.js).
let pendingFocus: { handle: string; optionName: string; value: string } | null =
  null;

function focusIfPending(
  node: HTMLAnchorElement | null,
  handle: string,
  optionName: string,
  value: string,
) {
  if (
    !node ||
    pendingFocus?.handle !== handle ||
    pendingFocus.optionName !== optionName ||
    pendingFocus.value !== value
  ) {
    return;
  }
  pendingFocus = null;
  node.focus();
}

export interface ProductDetailsProps {
  product: ProductDetail;
  /** Server-rendered description and specs, shown under the buy box. */
  children?: ReactNode;
}

export function ProductDetails({ product, children }: ProductDetailsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <ProductView
      context="page"
      product={product}
      className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20"
    >
      <ProductProvider
        product={product}
        onSelect={(result) => {
          router.replace(
            variantUrl(
              product,
              result.selectedOptions,
              result.selectedVariant?.product?.handle,
              searchParams,
            ),
            { scroll: false },
          );
        }}
      >
        <ProductGallery product={product} />
        <div className="flex flex-col gap-8 lg:sticky lg:top-28 lg:self-start">
          <ProductSummary product={product} />
          <VariantSelector product={product} />
          <AddToCart product={product} />
          {children}
        </div>
      </ProductProvider>
    </ProductView>
  );
}

function ProductGallery({ product }: { product: ProductDetail }) {
  const { selectedVariant } = useProduct();
  const images =
    product.images.nodes.length > 0
      ? product.images.nodes
      : product.featuredImage
        ? [product.featuredImage]
        : [];

  // A thumbnail pick holds until the shopper picks another variant: then the
  // variant's own image takes over again.
  const [picked, setPicked] = useState<{
    variantId: string | undefined;
    url: string;
  } | null>(null);
  const variantImageUrl = selectedVariant?.image?.url ?? images[0]?.url;
  const activeUrl =
    picked && picked.variantId === selectedVariant?.id
      ? picked.url
      : variantImageUrl;
  const active =
    images.find((image) => image.url === activeUrl) ??
    selectedVariant?.image ??
    images[0];

  if (!active) {
    return (
      <div className="bg-secondary rounded-card text-muted-foreground flex aspect-square items-center justify-center text-sm">
        No image
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div className="bg-secondary rounded-card relative aspect-square overflow-hidden">
        <Image
          key={active.url}
          src={active.url}
          alt={active.altText || product.title}
          fill
          preload
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 1280px) 46vw, (min-width: 1024px) 52vw, 100vw"
          className="object-cover"
        />
      </div>
      {images.length > 1 ? (
        <ul
          aria-label="Product images"
          className="grid grid-cols-5 gap-2 sm:grid-cols-6 sm:gap-3"
        >
          {images.map((image, index) => {
            const isActive = image.url === active.url;
            return (
              <li key={image.id ?? image.url}>
                <button
                  type="button"
                  aria-label={`Show image ${index + 1} of ${images.length}`}
                  aria-pressed={isActive}
                  onClick={() =>
                    setPicked({
                      variantId: selectedVariant?.id,
                      url: image.url,
                    })
                  }
                  className={cn(
                    "bg-secondary focus-visible:ring-ring relative block aspect-square w-full overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                    isActive
                      ? "ring-foreground ring-2 ring-offset-2"
                      : "opacity-80 hover:opacity-100",
                  )}
                >
                  <Image
                    src={image.url}
                    alt=""
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function ProductSummary({ product }: { product: ProductDetail }) {
  const { selectedVariant } = useProduct();
  const price = selectedVariant?.price ?? product.priceRange.minVariantPrice;
  const rating = parseRating(product.rating?.value);
  const ratingCount = parseCount(product.ratingCount?.value);
  const compareAt = selectedVariant?.compareAtPrice;
  const isOnSale =
    compareAt != null && Number(compareAt.amount) > Number(price.amount);

  return (
    <div className="flex flex-col gap-3">
      {product.productType ? (
        <p className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">
          {product.productType}
        </p>
      ) : null}
      <h1 className="text-4xl font-extrabold tracking-tight text-balance lg:text-5xl">
        {product.title}
      </h1>
      {rating && ratingCount > 0 ? (
        <a
          href="#reviews"
          className="flex w-fit items-center gap-2 text-sm hover:underline hover:underline-offset-4"
        >
          <RatingStars rating={rating.rating} max={rating.max} />
          <span className="text-muted-foreground">
            {rating.rating.toFixed(1)} · {ratingCount}{" "}
            {ratingCount === 1 ? "review" : "reviews"}
          </span>
        </a>
      ) : null}
      <p className="flex items-baseline gap-3 text-2xl font-bold tabular-nums">
        {!selectedVariant &&
        product.priceRange.maxVariantPrice.amount !== price.amount ? (
          <span className="text-muted-foreground text-base font-medium">
            From
          </span>
        ) : null}
        <span className={cn(isOnSale && "text-destructive")}>
          {formatPrice(price)}
        </span>
        {isOnSale ? (
          <s className="text-muted-foreground text-lg font-medium">
            <span className="sr-only">Regular price </span>
            {formatPrice(compareAt)}
          </s>
        ) : null}
      </p>
    </div>
  );
}

function VariantSelector({ product }: { product: ProductDetail }) {
  const { options, register } = useProductForm();
  const searchParams = useSearchParams();

  if (options.every((option) => option.values.length <= 1)) return null;

  return (
    <div className="flex flex-col gap-6">
      {options.map((option) => {
        const selected = option.values.find((value) => value.selected);
        const isSwatch = option.values.some(
          (value) => value.swatch?.color || value.swatch?.image,
        );

        return (
          <fieldset key={option.name} className="flex flex-col gap-3">
            <legend className="mb-3 text-sm font-semibold">
              {option.name}
              {selected ? (
                <span className="text-muted-foreground font-normal">
                  : {selected.name}
                  {!selected.available ? " — sold out" : null}
                </span>
              ) : null}
            </legend>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => {
                const swatchColor = value.swatch?.color ?? undefined;
                const swatchImage =
                  value.swatch?.image?.previewImage?.url ?? undefined;
                const label = isSwatch ? (
                  <span
                    aria-hidden
                    className="block size-full rounded-full bg-cover bg-center"
                    style={{
                      backgroundColor: swatchColor,
                      backgroundImage: swatchImage
                        ? `url(${swatchImage})`
                        : undefined,
                    }}
                  />
                ) : (
                  value.name
                );
                const className = cn(
                  "focus-visible:ring-ring relative inline-flex items-center justify-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2",
                  isSwatch
                    ? "size-10 rounded-full p-1 ring-1 ring-border"
                    : "border-border h-11 min-w-14 rounded-full border px-5 text-sm font-semibold",
                  value.selected &&
                    (isSwatch
                      ? "ring-foreground ring-2"
                      : "bg-foreground text-background border-foreground"),
                  !value.selected &&
                    !isSwatch &&
                    "bg-background hover:border-foreground",
                  // Sold out stays interactive: strike it through instead.
                  !value.available &&
                    (isSwatch
                      ? "opacity-50 after:absolute after:inset-x-1 after:top-1/2 after:h-px after:-rotate-45 after:bg-current"
                      : "text-muted-foreground line-through"),
                );

                if (!value.exists) {
                  return (
                    <button
                      key={value.name}
                      type="button"
                      disabled
                      aria-pressed={value.selected}
                      aria-label={
                        isSwatch ? `${value.name} (unavailable)` : undefined
                      }
                      className={cn(className, "cursor-not-allowed opacity-30")}
                    >
                      {label}
                    </button>
                  );
                }

                const href = variantUrl(
                  product,
                  value.selectedOptions,
                  value.handle,
                  searchParams,
                );
                const soldOut = !value.available ? (
                  <span className="sr-only"> (Sold out)</span>
                ) : null;

                if (value.handle !== product.handle) {
                  return (
                    <Link
                      key={value.name}
                      href={href}
                      scroll={false}
                      aria-label={isSwatch ? value.name : undefined}
                      title={isSwatch ? value.name : undefined}
                      data-available={value.available ? "true" : "false"}
                      onNavigate={() => {
                        pendingFocus = {
                          handle: value.handle,
                          optionName: option.name,
                          value: value.name,
                        };
                      }}
                      className={className}
                    >
                      {label}
                      {soldOut}
                    </Link>
                  );
                }

                return (
                  <Link
                    key={value.name}
                    href={href}
                    scroll={false}
                    ref={(node) =>
                      focusIfPending(
                        node,
                        product.handle,
                        option.name,
                        value.name,
                      )
                    }
                    aria-current={value.selected ? "true" : undefined}
                    aria-label={
                      isSwatch
                        ? `${value.name}${value.available ? "" : " (Sold out)"}`
                        : undefined
                    }
                    title={isSwatch ? value.name : undefined}
                    data-available={value.available ? "true" : "false"}
                    onNavigate={(event) => {
                      // The provider owns URL sync: stop Link from navigating twice.
                      event.preventDefault();
                      register("optionValue", {
                        optionName: option.name,
                        value: value.name,
                      }).onClick();
                    }}
                    className={className}
                  >
                    {label}
                    {isSwatch ? null : soldOut}
                  </Link>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

const MAX_QUANTITY = 99;

function AddToCart({ product }: { product: ProductDetail }) {
  const { options, selectedVariant, register, formProps, pending, errors } =
    useProductForm();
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
    <form {...formProps()} className="flex flex-col gap-3">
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
          <label htmlFor="product-quantity" className="sr-only">
            Quantity
          </label>
          <input
            id="product-quantity"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_QUANTITY}
            {...register("quantity", { value: quantity })}
            onChange={(event) => {
              const next = Number(event.target.value);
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
