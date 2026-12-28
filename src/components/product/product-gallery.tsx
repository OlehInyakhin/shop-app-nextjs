"use client";

import { useState } from "react";

import { useProduct } from "@/components/product/product-form";
import {
  galleryClass,
  GalleryEmpty,
  GalleryImage,
  galleryImages,
  gallerySlideClass,
} from "@/components/product/product-gallery-layout";
import { ProductLightbox } from "@/components/product/product-lightbox";
import { useCarousel } from "@/hooks/use-carousel";
import type { ProductFormData } from "@/lib/catalog/products";

/** Tiles on desktop, a swipeable row on mobile; a click opens the lightbox. */
export function ProductGallery({ product }: { product: ProductFormData }) {
  const { selectedVariant } = useProduct();
  const images = galleryImages(product, selectedVariant?.image);

  // Another variant photo comes first in the list: remount, so the carousel
  // starts from it.
  return images.length > 0 ? (
    <Gallery key={images[0].url} images={images} title={product.title} />
  ) : (
    <GalleryEmpty />
  );
}

function Gallery({
  images,
  title,
}: {
  images: ReturnType<typeof galleryImages>;
  title: string;
}) {
  const {
    ref,
    index: active,
    scrollTo,
  } = useCarousel({
    breakpoints: { "(min-width: 1024px)": { active: false } },
  });
  const [lightbox, setLightbox] = useState<{ open: boolean; index: number }>({
    open: false,
    index: 0,
  });

  return (
    <div className="relative">
      <div ref={ref} className={galleryClass.viewport}>
        <ul aria-label="Product images" className={galleryClass.track}>
          {images.map((image, index) => (
            <li
              key={image.url}
              className={gallerySlideClass(index, images.length)}
            >
              <button
                type="button"
                aria-label={`Open image ${index + 1} of ${images.length}`}
                aria-haspopup="dialog"
                onClick={() => setLightbox({ open: true, index })}
                className="rounded-card focus-visible:ring-ring block w-full cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              >
                <GalleryImage image={image} title={title} index={index} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {images.length > 1 ? (
        <p
          aria-hidden="true"
          className="bg-paper/90 text-espresso pointer-events-none absolute right-3 bottom-3 rounded-full px-3 py-1 text-xs font-semibold tabular-nums lg:hidden"
        >
          {active + 1} / {images.length}
        </p>
      ) : null}
      <ProductLightbox
        images={images}
        title={title}
        open={lightbox.open}
        startIndex={lightbox.index}
        onOpenChange={(open) => setLightbox((state) => ({ ...state, open }))}
        // The mobile row follows, so closing does not jump back.
        onIndexChange={(index) => scrollTo(index, true)}
      />
    </div>
  );
}
