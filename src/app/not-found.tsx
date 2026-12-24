import { handleShopifyRedirects } from "@shopify/hydrogen";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { StatusMessage } from "@/components/shared/status-message";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { routeTemplates } from "@/lib/route-templates";
import { getStorefrontClient } from "@/lib/storefront";

export default function NotFound() {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectChecker />
      </Suspense>
      <StatusMessage
        code="404"
        title="Page not found"
        description="The page you are looking for does not exist or has moved."
      >
        <Link href="/" className={cn(buttonVariants({ size: "pill" }))}>
          Back to home
        </Link>
      </StatusMessage>
    </>
  );
}

/** Shopify URL redirects (Admin → Navigation → URL redirects), checked only after a 404. */
async function RedirectChecker() {
  await connection();
  const url = (await headers()).get("x-storefront-url");
  if (!url) return null;

  const result = await handleShopifyRedirects({
    request: new Request(url),
    routeTemplates,
    storefrontClient: await getStorefrontClient(),
  });
  const location = result?.headers.get("location");
  if (location) redirect(location);

  return null;
}
