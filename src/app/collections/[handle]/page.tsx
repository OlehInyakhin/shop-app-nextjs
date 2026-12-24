import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/shared/section-heading";
import { getCollection } from "@/lib/catalog/collections";

export async function generateMetadata(
  props: PageProps<"/collections/[handle]">,
): Promise<Metadata> {
  const { handle } = await props.params;
  const collection = await getCollection(handle);

  if (!collection) return { title: "Collection not found" };

  return {
    title: collection.title,
    description: collection.description || undefined,
  };
}

export default function CollectionPage(
  props: PageProps<"/collections/[handle]">,
) {
  return (
    <div className="container-page flex flex-1 flex-col py-12 lg:py-16">
      <Suspense
        fallback={
          <div className="text-muted-foreground text-sm">
            Loading collection…
          </div>
        }
      >
        <CollectionContent params={props.params} />
      </Suspense>
    </div>
  );
}

async function CollectionContent({
  params,
}: Pick<PageProps<"/collections/[handle]">, "params">) {
  const { handle } = await params;
  const collection = await getCollection(handle);

  if (!collection) notFound();

  return (
    <>
      <SectionHeading
        eyebrow="Collection"
        title={collection.title}
        description={collection.description}
      />
      <div className="mt-10">
        <ProductGrid
          products={collection.products.nodes}
          emptyTitle="This collection is empty"
          emptyDescription="Products added to this collection in Shopify will appear here."
        />
      </div>
    </>
  );
}
