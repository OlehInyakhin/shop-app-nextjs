import { getStandardRoute } from "@shopify/hydrogen";
import type { Metadata } from "next";
import Link from "next/link";

import { CollectionCard } from "@/components/collection/collection-card";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { getCollections } from "@/lib/catalog/collections";
import { routeTemplates } from "@/lib/route-templates";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Collections",
  description: "Browse our coffee, stoneware and brewing gear by collection.",
};

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <div className="container-page flex-1 py-10 lg:py-14">
      <SectionHeading
        as="h1"
        title="Collections"
        action={
          <Link
            href={getStandardRoute(routeTemplates, "collection", {
              collectionHandle: "all",
            })}
            className={cn(buttonVariants({ variant: "outline", size: "pill" }))}
          >
            Shop all
          </Link>
        }
      />
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
        {collections.map((collection, index) => (
          <li key={collection.id}>
            <CollectionCard
              collection={collection}
              eager={index < 2}
              sizes="(min-width: 1320px) 310px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
