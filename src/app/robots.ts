import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        disallow: [
          "/admin",
          "/cart",
          "/account",
          "/checkout",
          "/buy/",
          "/discount/",
          "/api/",
          "/__shopify",
          "/search",
          "/collections/*sort_by*",
          "/collections/*filter*&*filter*",
        ],
      },
      {
        // AdsBot ignores the "*" group.
        userAgent: "adsbot-google",
        disallow: ["/cart", "/account", "/checkout", "/search"],
      },
    ],
  };
}
