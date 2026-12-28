"use client";

import type { ReactNode } from "react";

import { CarouselArrows } from "@/components/shared/carousel-arrows";
import { useCarousel } from "@/hooks/use-carousel";
import { cn } from "@/lib/utils";

interface HeroCarouselProps {
  /** Server-rendered slides. */
  slides: { id: string; content: ReactNode }[];
}

/** No autoplay: the first slide stays put until the shopper moves on. */
export function HeroCarousel({ slides }: HeroCarouselProps) {
  const { ref, index, prev, next, scrollTo } = useCarousel();

  return (
    <div role="group" aria-roledescription="carousel" aria-label="Highlights">
      <div ref={ref} className="rounded-sheet overflow-hidden">
        <div className="-ml-4 flex touch-pan-y touch-pinch-zoom">
          {slides.map((slide, position) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${position + 1} of ${slides.length}`}
              // Off-screen links must not take keyboard focus.
              inert={position !== index}
              className="min-w-0 shrink-0 grow-0 basis-full pl-4"
            >
              {slide.content}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="-ml-2 flex">
          {slides.map((slide, position) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Go to slide ${position + 1}`}
              aria-current={position === index}
              onClick={() => scrollTo(position)}
              className="group focus-visible:ring-ring flex h-11 items-center rounded-full px-2 outline-none focus-visible:ring-2"
            >
              <span
                className={cn(
                  "h-2 rounded-full transition-all",
                  position === index
                    ? "bg-espresso w-8"
                    : "bg-espresso/40 group-hover:bg-espresso/70 w-2",
                )}
              />
            </button>
          ))}
        </div>
        <CarouselArrows
          index={index}
          count={slides.length}
          onPrev={prev}
          onNext={next}
        />
      </div>
    </div>
  );
}
