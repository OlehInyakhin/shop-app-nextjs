import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  images: {
    // Shopify's CDN sizes the images; see src/lib/shopify-image-loader.ts.
    loader: "custom",
    loaderFile: "./src/lib/shopify-image-loader.ts",
  },
};

export default nextConfig;
