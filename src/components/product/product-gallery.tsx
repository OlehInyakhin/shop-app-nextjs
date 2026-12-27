"use client";

import Image from "next/image";
import { useState } from "react";

import { useProduct } from "@/components/product/product-form";
import { ProductImageFrame } from "@/components/product/product-image-frame";
import type { ProductFormData } from "@/lib/catalog/products";
import { cn } from "@/lib/utils";

export function ProductGallery({ product }: { product: ProductFormData }) {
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

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <ProductImageFrame image={active} title={product.title} />
      {images.length > 1 ? (
        <ul
          aria-label="Product images"
          className="grid grid-cols-5 gap-2 sm:grid-cols-6 sm:gap-3"
        >
          {images.map((image, index) => {
            const isActive = image.url === active?.url;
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
