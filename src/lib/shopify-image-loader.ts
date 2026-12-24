"use client";

import type { ImageLoaderProps } from "next/image";

const SHOPIFY_CDN_HOSTS = ["cdn.shopify.com"];

function isShopifyImageHost(hostname: string) {
  return SHOPIFY_CDN_HOSTS.some(
    (host) => hostname === host || hostname.endsWith(`.${host}`),
  );
}

/**
 * next/image loader: Shopify's CDN resizes images itself (hydrogen-image
 * skill), so the Next.js optimizer is skipped. Other hosts pass through.
 */
export default function shopifyImageLoader({ src, width }: ImageLoaderProps) {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return src;
  }
  if (!isShopifyImageHost(url.hostname)) return src;
  url.searchParams.set("width", String(width));
  return url.toString();
}
