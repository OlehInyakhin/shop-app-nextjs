import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeading } from "@/components/shared/section-heading";
import { getCollectionByHandle } from "@/lib/shopify/storefront";

export async function generateMetadata(
  props: PageProps<"/collections/[handle]">,
): Promise<Metadata> {
  const { handle } = await props.params;

  try {
    const collection = await getCollectionByHandle(handle);

    if (!collection) {
      return {
        title: "Коллекция не найдена",
      };
    }

    return {
      title: collection.title,
      description:
        collection.description || `Коллекция ${collection.title} в storefront.`,
    };
  } catch {
    return {
      title: "Коллекция",
    };
  }
}

export default async function CollectionPage(
  props: PageProps<"/collections/[handle]">,
) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-14">
      <Suspense
        fallback={
          <div className="text-muted-foreground text-sm">
            Загрузка коллекции...
          </div>
        }
      >
        <CollectionContent params={props.params} />
      </Suspense>
    </main>
  );
}

async function CollectionContent({
  params,
}: Pick<PageProps<"/collections/[handle]">, "params">) {
  const { handle } = await params;

  let collection = null;

  try {
    collection = await getCollectionByHandle(handle);
  } catch {
    collection = null;
  }

  if (!collection) {
    notFound();
  }

  return (
    <>
      <SectionHeading
        eyebrow="Коллекция"
        title={collection.title}
        description={
          collection.description || "Подборка товаров из Shopify storefront."
        }
      />

      {collection.products.length > 0 ? (
        <div className="mt-10">
          <ProductGrid products={collection.products} />
        </div>
      ) : (
        <div className="mt-10">
          <EmptyState
            title="В коллекции пока нет товаров"
            description="Добавьте товары в эту коллекцию в Shopify, и они появятся здесь после обновления данных."
          />
        </div>
      )}
    </>
  );
}
