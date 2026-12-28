import { getStandardRoute } from "@shopify/hydrogen";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { PromoBanner } from "@/components/home/promo-banner";
import { buttonVariants } from "@/components/ui/button";
import type { LandingSection } from "@/lib/catalog/content";
import type { PromoSchedule } from "@/lib/countdown";
import { defaultLocale } from "@/lib/money";
import { routeTemplates } from "@/lib/route-templates";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

type PromoProps = Extract<LandingSection, { type: "promo" }>;

/** Says in words what the timer counts to. */
function scheduleNote({ mode, endsAt, dailyTime }: PromoSchedule) {
  if (mode === "daily") {
    const time = new Date(`2000-01-01T${dailyTime}:00Z`).toLocaleTimeString(
      defaultLocale,
      { timeZone: "UTC", hour: "numeric", minute: "2-digit" },
    );
    return `Starts over every day at ${time} ET`;
  }
  if (!endsAt) return null;
  const end = new Date(endsAt).toLocaleString(defaultLocale, {
    timeZone: site.timeZone,
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return `Ends ${end} ET`;
}

export function PromoSection({
  id,
  heading,
  subheading,
  code,
  ctaLabel,
  ctaCollectionHandle,
  schedule,
}: PromoProps) {
  return (
    <PromoBanner
      headingId={`section-${id}`}
      heading={heading}
      subheading={subheading}
      code={code}
      schedule={schedule}
      timeZone={site.timeZone}
      // Formatted here: Node and browsers can use different spaces in dates.
      note={scheduleNote(schedule)}
    >
      {ctaLabel && ctaCollectionHandle ? (
        <Link
          href={getStandardRoute(routeTemplates, "collection", {
            collectionHandle: ctaCollectionHandle,
          })}
          className={cn(
            buttonVariants({ size: "pill" }),
            "bg-paper text-espresso hover:bg-cream",
          )}
        >
          {ctaLabel}
          <ArrowRight aria-hidden="true" />
        </Link>
      ) : null}
    </PromoBanner>
  );
}
