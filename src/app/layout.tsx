import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageViewTracker } from "@/components/analytics/analytics-tracker";
import { ShopScripts } from "@/components/analytics/shop-scripts";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { CartProviders } from "@/components/providers/cart-providers";
import { getCartRewards } from "@/lib/catalog/rewards";
import { getShopIdentity } from "@/lib/env";
import { manrope } from "@/lib/fonts";
import { i18n } from "@/lib/i18n";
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
        <ShopScripts shop={getShopIdentity()} i18n={i18n.defaultLocale} />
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
        <Suspense fallback={null}>
          <PageViewTracker />
        </Suspense>
        {/* Cookieless; their scripts exist only on Vercel deployments. */}
        {process.env.VERCEL ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  );
}
