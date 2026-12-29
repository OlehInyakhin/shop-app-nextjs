import { getStandardRoute } from "@shopify/hydrogen";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { CollectionCardData } from "@/lib/catalog/fragments";
import { routeTemplates } from "@/lib/route-templates";

export function CollectionCard({
  collection,
  sizes = "(min-width: 1320px) 420px, (min-width: 640px) 33vw, 100vw",
  eager = false,
}: {
  collection: CollectionCardData;
  sizes?: string;
  /** For cards on the first screen. */
  eager?: boolean;
}) {
  return (
    <Link
      href={getStandardRoute(routeTemplates, "collection", {
        collectionHandle: collection.handle,
      })}
      className="group rounded-card bg-secondary focus-visible:ring-ring relative block aspect-[16/10] overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-offset-4 sm:aspect-[4/5]"
    >
      {collection.image ? (
        <Image
          src={collection.image.url}
          alt=""
          fill
          loading={eager ? "eager" : "lazy"}
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : null}
      <span className="bg-paper text-espresso absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-base font-bold shadow-sm">
        {collection.title}
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform group-hover:translate-x-0.5"
        />
      </span>
    </Link>
  );
}
