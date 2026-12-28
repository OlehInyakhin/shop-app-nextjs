import type { Metadata } from "next";

import { CartDrawer } from "@/components/cart/cart-drawer";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { CartProviders } from "@/components/providers/cart-providers";
import { getCartRewards } from "@/lib/catalog/rewards";
import { manrope } from "@/lib/fonts";
import { site } from "@/lib/site";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${site.name}: specialty coffee and stoneware`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Cached, so the layout stays part of the static shell.
  const rewards = await getCartRewards();

  return (
    <html lang="en" className={`${manrope.variable} h-full antialiased`}>
      <head>
        {/* Shopify Standard Actions: the cart store sends cart changes through
            it. ShopifyScripts (analytics, phase 6) will include it. */}
        <script
          type="module"
          src="https://cdn.shopify.com/storefront/standard-actions.js"
          async
        />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="bg-primary text-primary-foreground sr-only z-50 rounded-full px-4 py-2 text-sm font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <CartProviders rewards={rewards}>
          <Header />
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
          <Footer />
          <CartDrawer />
        </CartProviders>
      </body>
    </html>
  );
}
