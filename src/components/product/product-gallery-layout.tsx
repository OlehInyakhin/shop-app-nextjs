import Image from "next/image";

import type { ProductFormData } from "@/lib/catalog/products";
import { cn } from "@/lib/utils";

type ProductImage = ProductFormData["images"]["nodes"][number];

/**
 * One markup for both layouts, shared by the static preview and the
 * interactive gallery: a swipeable row on mobile, tiles from `lg`.
 */
export const galleryClass = {
  viewport: "relative -mx-4 overflow-hidden sm:mx-0 lg:overflow-visible",
  track: "flex touch-pan-y touch-pinch-zoom lg:grid lg:grid-cols-2 lg:gap-4",
};

/** The first photo is large; an odd last tile fills its row. */
export function gallerySlideClass(index: number, count: number) {
  const wide = index === count - 1 && (count - 1) % 2 === 1;
  return cn(
    "relative min-w-0 shrink-0 grow-0 basis-full px-4 sm:px-0 lg:px-0",
    (index === 0 || wide) && "lg:col-span-2",
    wide && index > 0 ? "[--tile:16/10]" : "[--tile:1/1]",
  );
}

/** Product photos with the selected variant's photo first. */
export function galleryImages(
  product: Pick<ProductFormData, "images" | "featuredImage">,
  variantImage: ProductImage | null | undefined,
): ProductImage[] {
  const all = product.images.nodes;
  const first = variantImage ?? all[0] ?? product.featuredImage;
  if (!first) return [];
  return [first, ...all.filter((image) => image.url !== first.url)];
}

export function GalleryImage({
  image,
  title,
  index,
}: {
  image: ProductImage;
  title: string;
  index: number;
}) {
  const primary = index === 0;
  return (
    <span className="bg-secondary rounded-card relative block aspect-square overflow-hidden lg:aspect-(--tile)">
      <Image
        src={image.url}
        alt={image.altText || title}
        fill
        // The first photo is the page's LCP image.
        preload={primary}
        loading={primary ? "eager" : "lazy"}
        fetchPriority={primary ? "high" : undefined}
        sizes={
          primary
            ? "(min-width: 1280px) 46vw, (min-width: 1024px) 52vw, 100vw"
            : "(min-width: 1280px) 23vw, (min-width: 1024px) 26vw, 100vw"
        }
        className="object-cover"
      />
    </span>
  );
}

export function GalleryEmpty() {
  return (
    <div className="bg-secondary rounded-card text-muted-foreground mx-4 flex aspect-square items-center justify-center text-sm sm:mx-0">
      No image
    </div>
  );
}
