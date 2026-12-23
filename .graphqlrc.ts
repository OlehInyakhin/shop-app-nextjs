import { ApiType, shopifyApiProject } from "@shopify/api-codegen-preset";

const config = {
  projects: {
    default: shopifyApiProject({
      apiType: ApiType.Storefront,
      apiVersion: "2026-10",
      documents: ["./src/**/*.{ts,tsx}", "!./src/lib/shopify/generated/**/*"],
      outputDir: "./src/lib/shopify/generated",
    }),
  },
};

export default config;
