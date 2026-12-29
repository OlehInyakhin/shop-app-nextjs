import { CollectionCard } from "@/components/collection/collection-card";
import { SectionHeading } from "@/components/shared/section-heading";
import type { LandingSection } from "@/lib/catalog/content";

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
            <CollectionCard collection={collection} />
          </li>
        ))}
      </ul>
    </section>
  );
}
