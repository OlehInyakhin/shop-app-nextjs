import { getStandardRoute } from "@shopify/hydrogen";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { SectionHeading } from "@/components/shared/section-heading";
import type { LandingSection } from "@/lib/catalog/content";
import { routeTemplates } from "@/lib/route-templates";

type CollectionsProps = Extract<LandingSection, { type: "collections" }>;

export function CollectionsSection({
  id,
  heading,
  subheading,
  collections,
}: CollectionsProps) {
  if (collections.length === 0) return null;
  const headingId = `section-${id}`;

  return (
    <section className="container-page" aria-labelledby={headingId}>
      <SectionHeading id={headingId} title={heading} description={subheading} />
      <ul className="mt-8 grid gap-4 sm:grid-cols-3 sm:gap-6">
        {collections.map((collection) => (
          <li key={collection.id}>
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
                  sizes="(min-width: 1320px) 420px, (min-width: 640px) 33vw, 100vw"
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
          </li>
        ))}
      </ul>
    </section>
  );
}
