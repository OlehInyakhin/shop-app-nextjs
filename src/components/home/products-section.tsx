import { getStandardRoute } from "@shopify/hydrogen";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonVariants } from "@/components/ui/button";
import type { LandingSection } from "@/lib/catalog/content";
import { routeTemplates } from "@/lib/route-templates";
import { cn } from "@/lib/utils";

type ProductsProps = Extract<LandingSection, { type: "products" }>;

export function ProductsSection({
  id,
  heading,
  subheading,
  ctaLabel,
  collectionHandle,
  products,
}: ProductsProps) {
  if (products.length === 0) return null;
  const headingId = `section-${id}`;

  return (
    <section className="container-page" aria-labelledby={headingId}>
      <SectionHeading
        id={headingId}
        title={heading}
        description={subheading}
        action={
          ctaLabel ? (
            <Link
              href={getStandardRoute(routeTemplates, "collection", {
                collectionHandle,
              })}
              className={cn(
                buttonVariants({ variant: "outline", size: "pill" }),
              )}
            >
              {ctaLabel}
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : null
        }
      />
      <div className="mt-8">
        <ProductGrid products={products} context="recommendation" />
      </div>
    </section>
  );
}
