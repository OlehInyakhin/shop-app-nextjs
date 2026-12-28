import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { DeliveryEstimate } from "@/components/product/delivery-estimate";
import { ProductDetails } from "@/components/product/product-details";
import { ProductHeading } from "@/components/product/product-heading";
import { productLayoutClass } from "@/components/product/product-layout";
import { ProductPairs } from "@/components/product/product-pairs";
import { ProductPreview } from "@/components/product/product-preview";
import { ProductReviews } from "@/components/product/product-reviews";
import { ProductSpecs } from "@/components/product/product-specs";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getProduct,
  getProductHandles,
  getProductSelection,
  isSellable,
  toProductFormData,
  type ProductDetail,
} from "@/lib/catalog/products";
import { getDeliverySettings } from "@/lib/catalog/delivery";
import { site } from "@/lib/site";
import { formatClockTime } from "@/lib/wall-clock";
import { toURLSearchParams } from "@/lib/search-params";

export async function generateStaticParams() {
  const handles = await getProductHandles();
  return handles.map((handle) => ({ handle }));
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

/**
 * Everything that does not depend on the selected variant renders before
 * `searchParams` is read, so it is part of the prerendered HTML.
 */
async function ProductContent({
  params,
  searchParams,
}: Pick<PageProps<"/products/[handle]">, "params" | "searchParams">) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!isSellable(product)) notFound();

  const heading = <ProductHeading product={product} />;
  const specs = <ProductSpecs product={product} />;
  const deliverySettings = await getDeliverySettings();
  const delivery = deliverySettings ? (
    <DeliveryEstimate
      settings={deliverySettings}
      timeZone={site.timeZone}
      orderByLabel={formatClockTime(deliverySettings.orderBy)}
    />
  ) : null;

  return (
    <>
      <Suspense
        fallback={
          <ProductPreview
            product={product}
            heading={heading}
            delivery={delivery}
          >
            {specs}
          </ProductPreview>
        }
      >
        <SelectedProduct
          product={product}
          searchParams={searchParams}
          heading={heading}
          delivery={delivery}
        >
          {specs}
        </SelectedProduct>
      </Suspense>
      <Suspense fallback={null}>
        <ProductPairs handle={product.handle} />
      </Suspense>
      <ProductReviews product={product} />
      <RecentlyViewed
        currentHandle={product.handle}
        className="mt-16 lg:mt-24"
      />
    </>
  );
}

async function SelectedProduct({
  product,
  searchParams,
  heading,
  delivery,
  children,
}: Pick<PageProps<"/products/[handle]">, "searchParams"> & {
  product: ProductDetail;
  heading: ReactNode;
  delivery: ReactNode;
  children: ReactNode;
}) {
  const search = toURLSearchParams(await searchParams).toString();
  const selected = await getProductSelection(product, search);

  return (
    <ProductDetails
      product={toProductFormData(selected ?? product)}
      heading={heading}
      delivery={delivery}
    >
      {children}
    </ProductDetails>
  );
}

function ProductSkeleton() {
  return (
    <div className={productLayoutClass}>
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
