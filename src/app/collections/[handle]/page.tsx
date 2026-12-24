import { getStandardRoute, parseCollectionParams } from "@shopify/hydrogen";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CollectionBrowser } from "@/components/collection/collection-browser";
import { CollectionPagination } from "@/components/collection/collection-pagination";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getCollectionHandles,
  getCollectionPage,
} from "@/lib/catalog/collections";
import { routeTemplates } from "@/lib/route-templates";
import { toURLSearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

// Prerenders the main collections' metadata at build time; other handles
// render on first request.
export async function generateStaticParams() {
  const handles = await getCollectionHandles();
  return handles.map((handle) => ({ handle }));
}

export async function generateMetadata(
  props: PageProps<"/collections/[handle]">,
): Promise<Metadata> {
  const { handle } = await props.params;
  const data = await getCollectionPage(handle, "");
  if (!data) return { title: "Collection not found" };

  const { collection } = data;
  return {
    title: collection.seo.title || collection.title,
    description:
      collection.seo.description || collection.description || undefined,
  };
}

export default function CollectionPage(
  props: PageProps<"/collections/[handle]">,
) {
  // URL data (params, searchParams) is read inside Suspense boundaries, so
  // every link to a collection shares one prefetched App Shell.
  return (
    <div className="container-page flex flex-1 flex-col py-10 lg:py-14">
      <Suspense fallback={<HeadingSkeleton />}>
        <CollectionHeading params={props.params} />
      </Suspense>
      <Suspense fallback={<ResultsSkeleton />}>
        <CollectionResults
          params={props.params}
          searchParams={props.searchParams}
        />
      </Suspense>
    </div>
  );
}

async function CollectionHeading({
  params,
}: Pick<PageProps<"/collections/[handle]">, "params">) {
  const { handle } = await params;
  const data = await getCollectionPage(handle, "");
  if (!data) notFound();

  return (
    <SectionHeading
      as="h1"
      title={data.collection.title}
      description={data.collection.description}
    />
  );
}

async function CollectionResults({
  params,
  searchParams,
}: Pick<PageProps<"/collections/[handle]">, "params" | "searchParams">) {
  const { handle } = await params;
  const path = getStandardRoute(routeTemplates, "collection", {
    collectionHandle: handle,
  });
  const search = toURLSearchParams(await searchParams).toString();
  const data = await getCollectionPage(handle, search);
  if (!data) notFound();

  const isFiltered =
    parseCollectionParams(new URLSearchParams(search)).filters.length > 0;

  return (
    <CollectionBrowser
      id={data.collection.id}
      handle={data.collection.handle}
      productsCount={data.products.length}
      dataSearch={search}
      availableFilters={data.availableFilters}
      currencyCode={data.currencyCode}
      action={path}
    >
      {data.products.length > 0 ? (
        <>
          <ProductGrid
            products={data.products}
            eagerCount={4}
            sizes="(min-width: 1280px) 18vw, (min-width: 1024px) 24vw, 50vw"
          />
          <CollectionPagination
            pageInfo={data.pageInfo}
            search={search}
            path={path}
          />
        </>
      ) : isFiltered ? (
        <EmptyState
          title="No products match these filters"
          description="Try removing a filter or widening the price range."
        >
          <Link
            href={path}
            className={cn(buttonVariants({ variant: "outline", size: "pill" }))}
          >
            Clear filters
          </Link>
        </EmptyState>
      ) : (
        <EmptyState
          title="This collection is empty"
          description="New products are on their way. Browse the rest of the shop in the meantime."
        >
          <Link
            href={getStandardRoute(routeTemplates, "collection", {
              collectionHandle: "all",
            })}
            className={cn(buttonVariants({ size: "pill" }))}
          >
            Shop all
          </Link>
        </EmptyState>
      )}
    </CollectionBrowser>
  );
}

function HeadingSkeleton() {
  return (
    <div className="max-w-2xl space-y-4">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-5 w-full max-w-md" />
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
      <div className="hidden space-y-6 lg:block">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-full rounded-full" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="flex flex-col gap-4">
              <Skeleton className="rounded-card aspect-square" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
