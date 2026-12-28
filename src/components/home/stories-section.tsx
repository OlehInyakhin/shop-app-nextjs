import { StoriesCarousel } from "@/components/home/stories-carousel";
import type { LandingSection } from "@/lib/catalog/content";

type StoriesProps = Extract<LandingSection, { type: "stories" }>;

export function StoriesSection({ id, stories, ...heading }: StoriesProps) {
  if (stories.length === 0) return null;
  const headingId = `section-${id}`;

  return (
    <section
      className="container-page overflow-x-clip"
      aria-labelledby={headingId}
    >
      <StoriesCarousel
        stories={stories}
        headingId={headingId}
        title={heading.heading}
        description={heading.subheading}
      />
    </section>
  );
}
