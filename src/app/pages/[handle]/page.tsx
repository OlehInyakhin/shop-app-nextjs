import { getStandardRoute } from "@shopify/hydrogen";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DataOptOut } from "@/components/analytics/data-opt-out";
import { EmptyState } from "@/components/shared/empty-state";
import { RichText } from "@/components/shared/rich-text";
import { TextPage, TextPageSkeleton } from "@/components/shared/text-page";
import { buttonVariants } from "@/components/ui/button";
import { getPage, getPageHandles } from "@/lib/catalog/pages";
import { routeTemplates } from "@/lib/route-templates";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  const handles = await getPageHandles();
  return handles.map((handle) => ({ handle }));
}

export async function generateMetadata(
  props: PageProps<"/pages/[handle]">,
): Promise<Metadata> {
  const { handle } = await props.params;
  const page = await getPage(handle);
  if (!page) return { title: "Page not found" };

  return {
    title: page.seo?.title || page.title,
    description: page.seo?.description || page.bodySummary || undefined,
  };
}

export default function ContentPage(props: PageProps<"/pages/[handle]">) {
  return (
    <div className="container-page flex-1 py-10 lg:py-14">
      <Suspense fallback={<TextPageSkeleton />}>
        <PageContent params={props.params} />
      </Suspense>
    </div>
  );
}

async function PageContent({
  params,
}: Pick<PageProps<"/pages/[handle]">, "params">) {
  const { handle } = await params;
  const page = await getPage(handle);
  if (!page) notFound();

  return (
    <TextPage title={page.title}>
      {page.body ? (
        <RichText html={page.body} />
      ) : (
        <EmptyState
          title="Nothing here yet"
          description="We are still writing this page. Browse the shop in the meantime."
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
      {handle === site.privacyChoicesPage ? <DataOptOut /> : null}
    </TextPage>
  );
}
