import { handleShopifyRedirects } from "@shopify/hydrogen";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { routeTemplates } from "@/lib/route-templates";
import { getStorefrontClient } from "@/lib/storefront";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-6xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <Suspense fallback={null}>
        <RedirectChecker />
      </Suspense>
      <p className="text-muted-foreground text-sm">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground max-w-md">
        The page you are looking for does not exist or has moved.
      </p>
      <Link
        href="/"
        className="text-sm font-medium underline underline-offset-4"
      >
        Back to home
      </Link>
    </main>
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
