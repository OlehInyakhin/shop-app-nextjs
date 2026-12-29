"use client";

import {
  ShopifyScripts,
  type ShopifyScriptsProps,
} from "@shopify/hydrogen/react";
import { useRouter } from "next/navigation";

import { routeTemplates } from "@/lib/route-templates";

/**
 * Shopify's runtime: Standard Actions, the analytics bus, the consent banner
 * and view events. A client component, because `navigate` is a function.
 */
export function ShopScripts({
  shop,
  i18n,
}: Pick<ShopifyScriptsProps, "shop" | "i18n">) {
  const router = useRouter();

  return (
    <ShopifyScripts
      shop={shop}
      i18n={i18n}
      routes={routeTemplates}
      navigate={(url) => router.push(url)}
      // The storefront belongs to the Headless sales channel.
      analytics={{ channel: "headless" }}
      // Where and when the banner shows: Admin → Settings → Customer privacy.
      consent={{ mode: "default-banner" }}
    />
  );
}
