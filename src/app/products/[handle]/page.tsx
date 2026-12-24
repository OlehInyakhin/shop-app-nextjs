import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductDetails } from "@/components/product/product-details";
import { ProductReviews } from "@/components/product/product-reviews";
import { ProductSpecs } from "@/components/product/product-specs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getProduct,
  getProductHandles,
  GIFT_TAG,
  type ProductDetail,
} from "@/lib/catalog/products";
import { toURLSearchParams } from "@/lib/search-params";

export async function generateStaticParams() {
  const handles = await getProductHandles();
  return handles.map((handle) => ({ handle }));
}

/** Free cart-tier gifts are added by the cart and never sold on their own. */
function isSellable(product: ProductDetail | null): product is ProductDetail {
  return product != null && !product.tags.includes(GIFT_TAG);
}

export async function generateMetadata(
  props: PageProps<"/products/[handle]">,
): Promise<Metadata> {
  const { handle } = await props.params;
  const product = await getProduct(handle);
  if (!isSellable(product)) return { title: "Product not found" };

  const image = product.featuredImage;
  return {
    title: product.seo.title || product.title,
    description: product.seo.description || product.description || undefined,
    openGraph: image
      ? {
          images: [
            {
              url: image.url,
              width: image.width ?? undefined,
              height: image.height ?? undefined,
              alt: image.altText ?? product.title,
            },
          ],
        }
      : undefined,
  };
}

export default function ProductPage(props: PageProps<"/products/[handle]">) {
  // URL data is read inside Suspense, so every product link shares one
  // prefetched App Shell (Partial Prefetching).
  return (
    <div className="container-page flex-1 py-8 lg:py-14">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent
          params={props.params}
          searchParams={props.searchParams}
        />
      </Suspense>
    </div>
  );
}

async function ProductContent({
  params,
  searchParams,
}: Pick<PageProps<"/products/[handle]">, "params" | "searchParams">) {
  const { handle } = await params;
  const search = toURLSearchParams(await searchParams).toString();
  const product = await getProduct(handle, search);
  if (!isSellable(product)) notFound();

  return (
    <>
      <ProductDetails product={product}>
        <ProductSpecs product={product} />
      </ProductDetails>
      <ProductReviews product={product} />
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
      <Skeleton className="rounded-card aspect-square" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="mt-6 h-11 w-2/3 rounded-full" />
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    </div>
  );
}
