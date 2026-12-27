"use client";

import Link from "next/link";

import { useProductForm } from "@/components/product/product-form";
import type { ProductFormData } from "@/lib/catalog/products";
import { cn } from "@/lib/utils";
import { variantUrl } from "@/lib/variant-url";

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

interface VariantSelectorProps {
  product: ProductFormData;
  /** Current URL params to keep in the option links (product page only). */
  searchParams?: Pick<URLSearchParams, "toString">;
}

export function VariantSelector({
  product,
  searchParams,
}: VariantSelectorProps) {
  const { options, register } = useProductForm();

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
