"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/shared/section-heading";
import type { ProductCardData } from "@/lib/catalog/fragments";
import {
  addRecentlyViewed,
  parseHandles,
  readRecentlyViewed,
  subscribeToRecentlyViewed,
} from "@/lib/recently-viewed";

const MAX_SHOWN = 4;

interface RecentlyViewedProps {
  /** Product page: remembered as viewed and left out of the list. */
  currentHandle?: string;
  className?: string;
}

/**
 * Only handles are stored; names, prices and stock are loaded fresh. Sits at
 * the end of a page, because it shows up after the page has loaded.
 */
export function RecentlyViewed({
  currentHandle,
  className,
}: RecentlyViewedProps) {
  const stored = useSyncExternalStore(
    subscribeToRecentlyViewed,
    readRecentlyViewed,
    () => "",
  );
  const [products, setProducts] = useState<ProductCardData[]>([]);

  const handles = parseHandles(stored)
    .filter((handle) => handle !== currentHandle)
    .slice(0, MAX_SHOWN);
  const query = handles.join(",");

  useEffect(() => {
    if (currentHandle) addRecentlyViewed(currentHandle);
  }, [currentHandle]);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    fetch(`/api/product-cards?handles=${encodeURIComponent(query)}`, {
      signal: controller.signal,
    })
      .then((response) =>
        response.ok ? (response.json() as Promise<ProductCardData[]>) : [],
      )
      .then(setProducts)
      .catch(() => {
        // Offline or left the page: an extra the page works without.
      });
    return () => controller.abort();
  }, [query]);

  // Products loaded for the previous list may be gone from this one.
  const visible = products.filter(({ handle }) => handles.includes(handle));
  if (visible.length === 0) return null;

  return (
    <section aria-labelledby="recently-viewed" className={className}>
      <SectionHeading id="recently-viewed" title="Recently viewed" />
      <div className="mt-8">
        <ProductGrid products={visible} context="recommendation" />
      </div>
    </section>
  );
}
