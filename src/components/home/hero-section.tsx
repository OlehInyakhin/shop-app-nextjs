import { getStandardRoute } from "@shopify/hydrogen";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import type { LandingSection } from "@/lib/catalog/content";
import { routeTemplates } from "@/lib/route-templates";
import { cn } from "@/lib/utils";

type HeroProps = Extract<LandingSection, { type: "hero" }> & {
  /** The first hero carries the page's h1 and the LCP image. */
  primary: boolean;
};

export function HeroSection({
  heading,
  subheading,
  ctaLabel,
  ctaCollectionHandle,
  image,
  primary,
}: HeroProps) {
  const Heading = primary ? "h1" : "h2";

  return (
    <section className="container-page">
      <div className="bg-secondary rounded-sheet grid overflow-hidden lg:min-h-[560px] lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-6 px-6 py-12 sm:px-12 lg:px-16 lg:py-20">
          <Heading className="text-4xl leading-[1.05] font-extrabold sm:text-5xl xl:text-6xl">
            {heading}
          </Heading>
          {subheading ? (
            <p className="text-muted-foreground max-w-md text-lg leading-8">
              {subheading}
            </p>
          ) : null}
          {ctaLabel && ctaCollectionHandle ? (
            <Link
              href={getStandardRoute(routeTemplates, "collection", {
                collectionHandle: ctaCollectionHandle,
              })}
              className={cn(buttonVariants({ size: "pill" }), "w-fit")}
            >
              {ctaLabel}
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        {image ? (
          <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto">
            <Image
              src={image.url}
              alt={image.altText ?? ""}
              fill
              sizes="(min-width: 1320px) 660px, (min-width: 1024px) 50vw, 100vw"
              preload={primary}
              loading={primary ? "eager" : "lazy"}
              fetchPriority={primary ? "high" : undefined}
              className="object-cover"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
