import { notFound } from "next/navigation";

import { CollectionsSection } from "@/components/home/collections-section";
import { FaqSection } from "@/components/home/faq-section";
import { FeaturesSection } from "@/components/home/features-section";
import { HeroSection } from "@/components/home/hero-section";
import { LooksSection } from "@/components/home/looks-section";
import { MarqueeSection } from "@/components/home/marquee-section";
import { ProductsSection } from "@/components/home/products-section";
import { PromoSection } from "@/components/home/promo-section";
import { QuizSection } from "@/components/home/quiz-section";
import { StoriesSection } from "@/components/home/stories-section";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { getLandingPage, type LandingSection } from "@/lib/catalog/content";
import { site } from "@/lib/site";

export default async function Home() {
  const page = await getLandingPage(site.landingPages.home);
  if (!page) notFound();

  const primaryHero = page.sections.find((s) => s.type === "hero")?.id;

  return (
    <div className="flex flex-col gap-16 pt-4 pb-20 sm:pt-6 lg:gap-24 lg:pb-28">
      {primaryHero ? null : <h1 className="sr-only">{site.name}</h1>}
      {page.sections.map((section) => (
        <Section
          key={section.id}
          section={section}
          primary={section.id === primaryHero}
        />
      ))}
      <RecentlyViewed className="container-page" />
    </div>
  );
}

function Section({
  section,
  primary,
}: {
  section: LandingSection;
  primary: boolean;
}) {
  switch (section.type) {
    case "hero":
      return <HeroSection {...section} primary={primary} />;
    case "stories":
      return <StoriesSection {...section} />;
    case "collections":
      return <CollectionsSection {...section} />;
    case "products":
      return <ProductsSection {...section} />;
    case "marquee":
      return <MarqueeSection {...section} />;
    case "looks":
      return <LooksSection {...section} />;
    case "promo":
      return <PromoSection {...section} />;
    case "quiz":
      return <QuizSection {...section} />;
    case "features":
      return <FeaturesSection {...section} />;
    case "faq":
      return <FaqSection {...section} />;
  }
}
