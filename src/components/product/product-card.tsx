import { getStandardRoute } from "@shopify/hydrogen";
import { ProductView } from "@shopify/hydrogen/react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { QuickAdd } from "@/components/product/quick-add";
import { RatingStars } from "@/components/shared/rating-stars";
import type { ProductCardData } from "@/lib/catalog/fragments";
import { formatPrice, isDiscounted } from "@/lib/money";
import { routeTemplates } from "@/lib/route-templates";
import { parseCount, parseRating } from "@/lib/reviews";
import { cn } from "@/lib/utils";

const MAX_SWATCHES = 5;

export interface ProductCardProps {
  product: ProductCardData;
  /** Above-the-fold cards: load the image eagerly (LCP). */
  eager?: boolean;
  /** Where the card is shown, for the product view analytics event. */
  context?: "collection" | "search" | "recommendation";
  sizes?: string;
}

/** The option whose values carry colour swatches (the glaze), if any. */
function swatchOption(product: ProductCardData) {
  return product.options.find((option) =>
    option.optionValues.some((value) => value.swatch?.color),
  );
}

export function ProductCard({
  product,
  eager = false,
  context = "collection",
  sizes = "(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, 50vw",
}: ProductCardProps) {
  const variant = product.selectedOrFirstAvailableVariant;
  const image = variant?.image ?? product.featuredImage;
  const swatches = swatchOption(product);
  const selectedValue = swatches
    ? variant?.selectedOptions.find((o) => o.name === swatches.name)?.value
    : undefined;
  const tint = swatches?.optionValues.find((v) => v.name === selectedValue)
    ?.swatch?.color;

  const min = product.priceRange.minVariantPrice;
  const max = product.priceRange.maxVariantPrice;
  const compareAt = product.compareAtPriceRange.minVariantPrice;
  const isOnSale = isDiscounted(min, compareAt);
  const hasRange = Number(max.amount) > Number(min.amount);
  const rating = parseRating(product.rating?.value);
  const ratingCount = parseCount(product.ratingCount?.value);
  const hasOneVariant = product.options.every(
    (option) => option.optionValues.length <= 1,
  );
  const colours = swatches?.optionValues.filter((v) => v.swatch?.color) ?? [];

  return (
    <ProductView
      context={context}
      product={{ id: product.id, title: product.title, handle: product.handle }}
      className="flex h-full flex-col gap-4"
    >
      <Link
        href={getStandardRoute(routeTemplates, "product", {
          productHandle: product.handle,
        })}
        className="group focus-visible:ring-ring rounded-card flex flex-1 flex-col gap-4 outline-none focus-visible:ring-2 focus-visible:ring-offset-4"
      >
        <div
          // The glaze colour, softened toward the page colour so dark glazes
          // still read as a light card. Coffee has no swatch: cream.
          style={tint ? ({ "--tint": tint } as CSSProperties) : undefined}
          className={cn(
            "rounded-card relative p-3 transition-colors sm:p-4",
            tint
              ? "bg-[color-mix(in_oklab,var(--tint)_32%,var(--color-paper))]"
              : "bg-secondary",
          )}
        >
          <div className="relative aspect-square overflow-hidden rounded-[0.875rem]">
            {image ? (
              <Image
                src={image.url}
                alt={image.altText || product.title}
                fill
                sizes={sizes}
                loading={eager ? "eager" : "lazy"}
                fetchPriority={eager ? "high" : undefined}
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="bg-muted text-muted-foreground flex h-full items-center justify-center text-sm">
                No image
              </div>
            )}
          </div>
          <div className="absolute top-5 left-5 flex gap-1.5 sm:top-6 sm:left-6">
            {!product.availableForSale ? (
              <span className="bg-espresso text-paper rounded-full px-2.5 py-1 text-xs font-semibold">
                Sold out
              </span>
            ) : isOnSale ? (
              <span className="bg-paper text-espresso rounded-full px-2.5 py-1 text-xs font-semibold">
                Sale
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-1.5 px-1">
          <h3 className="text-base leading-snug font-bold group-hover:underline group-hover:underline-offset-4">
            {product.title}
          </h3>
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="font-semibold">
              {hasRange ? "From " : null}
              {formatPrice(min)}
            </span>
            {isOnSale ? (
              <span className="text-muted-foreground line-through">
                <span className="sr-only">Regular price </span>
                {formatPrice(compareAt)}
              </span>
            ) : null}
          </p>
          {rating && ratingCount > 0 ? (
            <p className="flex items-center gap-1.5 text-xs">
              <RatingStars
                rating={rating.rating}
                max={rating.max}
                size="size-3.5"
              />
              <span className="text-muted-foreground" aria-hidden>
                ({ratingCount})
              </span>
              <span className="sr-only">{`${ratingCount} reviews`}</span>
            </p>
          ) : null}
          {colours.length > 1 ? (
            <p className="mt-1 flex items-center gap-1.5">
              <span className="sr-only">
                {`${colours.length} ${swatches?.name.toLowerCase() ?? "colour"}s`}
              </span>
              {colours.slice(0, MAX_SWATCHES).map((value) => (
                <span
                  key={value.name}
                  aria-hidden="true"
                  title={value.name}
                  className="border-espresso/15 size-3.5 rounded-full border"
                  style={{ backgroundColor: value.swatch?.color ?? undefined }}
                />
              ))}
              {colours.length > MAX_SWATCHES ? (
                <span
                  aria-hidden="true"
                  className="text-muted-foreground text-xs"
                >
                  +{colours.length - MAX_SWATCHES}
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
      </Link>
      {product.availableForSale ? (
        <QuickAdd
          handle={product.handle}
          title={product.title}
          variantId={hasOneVariant ? (variant?.id ?? null) : null}
        />
      ) : null}
    </ProductView>
  );
}
