"use client";

import { useEffect } from "react";

import { AnalyticsEvent, getAnalytics } from "@/lib/analytics";
import type { ProductFormData } from "@/lib/catalog/products";

/** One event per product page: choosing another variant sends nothing. */
export function ProductViewTracker({ product }: { product: ProductFormData }) {
  useEffect(() => {
    const variant = product.selectedOrFirstAvailableVariant;
    if (!variant) return;
    getAnalytics()?.publish(AnalyticsEvent.PRODUCT_VIEWED, {
      products: [
        {
          id: product.id,
          title: product.title,
          price: variant.price,
          vendor: product.vendor,
          variantId: variant.id,
          variantTitle: variant.title,
          quantity: 1,
          sku: variant.sku,
          productType: product.productType,
        },
      ],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  return null;
}

export function CollectionViewTracker({
  id,
  handle,
}: {
  id: string;
  handle: string;
}) {
  useEffect(() => {
    getAnalytics()?.publish(AnalyticsEvent.COLLECTION_VIEWED, {
      collection: { id, handle },
    });
  }, [id, handle]);

  return null;
}

/** One event per search term: filters and sort send nothing. */
export function SearchViewTracker({
  term,
  totalCount,
}: {
  term: string;
  totalCount: number;
}) {
  useEffect(() => {
    getAnalytics()?.publish(AnalyticsEvent.SEARCH_VIEWED, {
      searchTerm: term,
      searchResults: { totalCount },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  return null;
}
