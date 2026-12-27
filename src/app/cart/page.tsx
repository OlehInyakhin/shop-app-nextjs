import type { Metadata } from "next";

import { CartPage } from "@/components/cart/cart-page";
import { SectionHeading } from "@/components/shared/section-heading";
import { cartHandlers } from "@/lib/cart-handlers";
import { getStorefrontClient } from "@/lib/storefront";

export const metadata: Metadata = {
  title: "Cart",
  robots: { index: false },
};

// The fallback of the cart drawer. It waits for the cart instead of streaming
// it behind a skeleton, so the cart is visible without JavaScript.
export const instant = false;

export default async function Page() {
  const storefrontClient = await getStorefrontClient();
  const { data } = await cartHandlers.get({ storefrontClient });

  return (
    <div className="container-page flex-1 py-10 lg:py-14">
      <SectionHeading as="h1" title="Cart" />
      <CartPage initialData={data} />
    </div>
  );
}
