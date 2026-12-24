import {
  Coffee,
  Flame,
  Gift,
  Hand,
  Leaf,
  Sparkles,
  Truck,
  type LucideIcon,
} from "lucide-react";

import type { LandingSection } from "@/lib/catalog/content";

type FeaturesProps = Extract<LandingSection, { type: "features" }>;

// Keys match the `icon` choices of the feature_item metaobject definition.
const ICONS: Record<string, LucideIcon> = {
  roast: Flame,
  hand: Hand,
  truck: Truck,
  gift: Gift,
  leaf: Leaf,
  cup: Coffee,
};

export function FeaturesSection({ id, heading, items }: FeaturesProps) {
  if (items.length === 0) return null;
  const headingId = `section-${id}`;

  return (
    <section className="container-page" aria-labelledby={headingId}>
      <div className="bg-espresso text-cream rounded-sheet px-6 py-14 sm:px-12 lg:px-16 lg:py-20">
        <h2
          id={headingId}
          className="text-paper text-3xl font-extrabold sm:text-4xl"
        >
          {heading}
        </h2>
        <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => {
            const Icon = (item.icon && ICONS[item.icon]) || Sparkles;
            return (
              <li key={item.id} className="flex flex-col gap-3">
                <span className="bg-cream text-espresso flex size-12 items-center justify-center rounded-full">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="text-paper text-lg font-bold">{item.title}</h3>
                {item.body ? (
                  <p className="text-cream text-sm leading-6">{item.body}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
