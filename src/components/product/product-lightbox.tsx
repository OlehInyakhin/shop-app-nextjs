"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import type { KeyboardEvent } from "react";

import type { galleryImages } from "@/components/product/product-gallery-layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { useCarousel } from "@/hooks/use-carousel";

interface LightboxSlidesProps {
  images: ReturnType<typeof galleryImages>;
  title: string;
  startIndex: number;
  onIndexChange: (index: number) => void;
}

interface ProductLightboxProps extends LightboxSlidesProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Full-screen photo carousel: swipe, arrow keys, prev / next buttons. */
export function ProductLightbox({
  open,
  onOpenChange,
  ...slides
}: ProductLightboxProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogPrimitive.Popup className="bg-paper text-espresso data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 flex flex-col duration-150 outline-none">
          <LightboxSlides {...slides} />
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}

function LightboxSlides({
  images,
  title,
  startIndex,
  onIndexChange,
}: LightboxSlidesProps) {
  const { ref, index, prev, next } = useCarousel({ startIndex });
  const count = images.length;

  function move(target: number) {
    if (target < 0 || target >= count) return;
    if (target < index) prev();
    else next();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") move(index - 1);
    else if (event.key === "ArrowRight") move(index + 1);
  }

  const arrowClass =
    "bg-card absolute top-1/2 size-11 -translate-y-1/2 rounded-full shadow-sm active:not-aria-[haspopup]:-translate-y-1/2";

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <DialogTitle className="truncate text-sm font-bold">
          {title}
        </DialogTitle>
        <div className="flex items-center gap-3">
          <p className="text-sm tabular-nums" aria-live="polite">
            <span className="sr-only">Image </span>
            {index + 1} / {count}
          </p>
          <DialogPrimitive.Close
            render={
              <Button
                variant="ghost"
                size="icon-lg"
                className="rounded-full"
                aria-label="Close gallery"
                onClick={() => onIndexChange(index)}
              />
            }
          >
            <X aria-hidden="true" className="size-5" />
          </DialogPrimitive.Close>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <div ref={ref} className="h-full overflow-hidden">
          <ul className="flex h-full touch-pan-y touch-pinch-zoom">
            {images.map((image, slide) => (
              <li
                key={image.url}
                aria-hidden={slide !== index}
                className="relative h-full min-w-0 shrink-0 grow-0 basis-full"
              >
                <Image
                  src={image.url}
                  alt={image.altText || title}
                  fill
                  sizes="100vw"
                  loading={Math.abs(slide - startIndex) <= 1 ? "eager" : "lazy"}
                  draggable={false}
                  className="object-contain p-4 select-none sm:px-20 sm:pb-8"
                />
              </li>
            ))}
          </ul>
        </div>
        {count > 1 ? (
          <>
            <Button
              variant="outline"
              className={`${arrowClass} left-3 sm:left-5`}
              aria-label="Previous image"
              disabled={index === 0}
              onClick={() => move(index - 1)}
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </Button>
            <Button
              variant="outline"
              className={`${arrowClass} right-3 sm:right-5`}
              aria-label="Next image"
              disabled={index === count - 1}
              onClick={() => move(index + 1)}
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
