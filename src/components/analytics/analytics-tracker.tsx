"use client";

import { useCartAnalytics } from "@shopify/hydrogen/react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { AnalyticsEvent, getAnalytics } from "@/lib/analytics";

/**
 * Page views. A selected variant, a filter or a sort only changes the query
 * and is not a new page; a new search term is. Reads URL data: render it
 * inside <Suspense>.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const term = pathname === "/search" ? searchParams.get("q") : null;

  useEffect(() => {
    getAnalytics()?.publish(AnalyticsEvent.PAGE_VIEWED);
  }, [pathname, term]);

  return null;
}

/** Cart changes confirmed by Shopify. Render it inside `CartProvider`. */
export function CartTracker() {
  useCartAnalytics();
  return null;
}
