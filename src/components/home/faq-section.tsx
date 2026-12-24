import { Plus } from "lucide-react";

import type { LandingSection } from "@/lib/catalog/content";

type FaqProps = Extract<LandingSection, { type: "faq" }>;

/** Native <details> accordion: works without JavaScript. */
export function FaqSection({ id, heading, items }: FaqProps) {
  if (items.length === 0) return null;
  const headingId = `section-${id}`;

  return (
    <section
      className="container-page grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16"
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="text-3xl font-extrabold sm:text-4xl">
        {heading}
      </h2>
      <div className="divide-border border-border divide-y border-y">
        {items.map((item) => (
          <details key={item.id} name={`faq-${id}`} className="group">
            <summary className="focus-visible:ring-ring flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-lg font-bold outline-none focus-visible:ring-2 [&::-webkit-details-marker]:hidden">
              {item.question}
              <Plus
                aria-hidden="true"
                className="size-5 shrink-0 transition-transform group-open:rotate-45"
              />
            </summary>
            <p className="text-muted-foreground max-w-prose pb-6 text-base leading-7">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
