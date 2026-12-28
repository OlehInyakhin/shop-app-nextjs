"use client";

import useEmblaCarousel from "embla-carousel-react";
import { useSyncExternalStore } from "react";

type CarouselOptions = NonNullable<Parameters<typeof useEmblaCarousel>[0]>;

/** Embla with its position as React state. Attach `ref` to the viewport. */
export function useCarousel(options: CarouselOptions = {}) {
  const [ref, api] = useEmblaCarousel({
    ...options,
    breakpoints: {
      ...options.breakpoints,
      "(prefers-reduced-motion: reduce)": { duration: 0 },
    },
  });
  const startIndex = options.startIndex ?? 0;

  function subscribe(onChange: () => void) {
    api?.on("select", onChange).on("reInit", onChange);
    return () => {
      api?.off("select", onChange).off("reInit", onChange);
    };
  }

  const index = useSyncExternalStore(
    subscribe,
    () => api?.selectedScrollSnap() ?? startIndex,
    () => startIndex,
  );
  /** Scroll positions: fewer than slides when several fit; 0 before init. */
  const snapCount = useSyncExternalStore(
    subscribe,
    () => api?.scrollSnapList().length ?? 0,
    () => 0,
  );

  return {
    ref,
    index,
    snapCount,
    prev: () => api?.scrollPrev(),
    next: () => api?.scrollNext(),
    scrollTo: (target: number, jump?: boolean) => api?.scrollTo(target, jump),
  };
}
