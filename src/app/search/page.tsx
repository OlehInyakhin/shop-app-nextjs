import { getStandardRoute, parseCollectionParams } from "@shopify/hydrogen";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CollectionBrowser } from "@/components/collection/collection-browser";
import { CollectionPagination } from "@/components/collection/collection-pagination";
import {
  ProductGrid,
  ProductGridSkeleton,
} from "@/components/product/product-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getSearchPage, searchTerm } from "@/lib/catalog/search";
import { routeTemplates } from "@/lib/route-templates";
import { toURLSearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Search",
  // Result pages are endless near-duplicates of the collections.
  robots: { index: false },
};

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <div className="container-page flex flex-1 flex-col py-10 lg:py-14">
      <SectionHeading as="h1" title="Search" />
      <Suspense fallback={<ResultsSkeleton />}>
        <SearchResults searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({
  searchParams,
}: Pick<PageProps<"/search">, "searchParams">) {
  const path = getStandardRoute(routeTemplates, "search", {});
  const search = toURLSearchParams(await searchParams).toString();
  const term = searchTerm(search);
  const data = await getSearchPage(search);
  const isFiltered =
    parseCollectionParams(new URLSearchParams(search)).filters.length > 0;

  return (
    <CollectionBrowser
      mode="search"
      totalCount={data?.totalCount}
      dataSearch={search}
      availableFilters={data?.availableFilters ?? []}
      currencyCode={data?.currencyCode ?? "USD"}
      action={path}
    >
      {!data ? (
        <p className="text-muted-foreground">
          Type what you are looking for: a roast, a brew method or a piece of
          stoneware.
        </p>
      ) : data.products.length > 0 ? (
        <>
          <ProductGrid
            products={data.products}
            eagerCount={4}
            context="search"
            sizes="(min-width: 1280px) 18vw, (min-width: 1024px) 24vw, 50vw"
          />
          <CollectionPagination
            pageInfo={data.pageInfo}
            search={search}
            path={path}
          />
        </>
      ) : (
        <EmptyState
          title={`No results for “${term}”`}
          description={
            isFiltered
              ? "Try removing a filter or widening the price range."
              : "Check the spelling or try a shorter word."
          }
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

function ResultsSkeleton() {
  return (
    <div className="mt-6 flex flex-col gap-10">
      <Skeleton className="h-11 max-w-xl rounded-full" />
      <ProductGridSkeleton />
    </div>
  );
}
