import { getStandardRoute } from "@shopify/hydrogen";
import Image from "next/image";
import Link from "next/link";

import { QuickAddDialog } from "@/components/product/quick-add";
import { SectionHeading } from "@/components/shared/section-heading";
import type { LandingSection, Look } from "@/lib/catalog/content";
import { formatPrice } from "@/lib/money";
import { routeTemplates } from "@/lib/route-templates";

type LooksProps = Extract<LandingSection, { type: "looks" }>;

export function LooksSection({ id, heading, subheading, looks }: LooksProps) {
  if (looks.length === 0) return null;
  const headingId = `section-${id}`;

  return (
    <section className="container-page" aria-labelledby={headingId}>
      <SectionHeading id={headingId} title={heading} description={subheading} />
      <ul className="mt-8 grid gap-x-6 gap-y-12 md:grid-cols-2">
        {looks.map((look) => (
          <li key={look.id}>
            <LookCard look={look} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const FRAME_RATIO = 4 / 5;

/**
 * Points are set on the whole photo, in percent, but the frame crops it
 * (`object-cover`): move them to where the object ends up.
 */
function framePosition(point: number, visibleShare: number) {
  return ((point / 100 - (1 - visibleShare) / 2) / visibleShare) * 100;
}

function LookCard({ look }: { look: Look }) {
  const { image, title, points } = look;
  const ratio =
    image.width && image.height ? image.width / image.height : FRAME_RATIO;
  const visibleX = Math.min(1, FRAME_RATIO / ratio);
  const visibleY = Math.min(1, ratio / FRAME_RATIO);

  return (
    <article className="flex flex-col gap-5">
      <div
        className="bg-secondary rounded-card relative overflow-hidden"
        style={{ aspectRatio: FRAME_RATIO }}
      >
        <Image
          src={image.url}
          alt={image.altText || title}
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-cover"
        />
        {points.map((point) => (
          <div
            key={point.id}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${framePosition(point.x, visibleX)}%`,
              top: `${framePosition(point.y, visibleY)}%`,
            }}
          >
            <QuickAddDialog
              handle={point.handle}
              title={point.title}
              initialOptions={point.options}
              trigger={
                <button
                  type="button"
                  aria-label={`Quick view: ${point.title}, ${formatPrice(point.price)}`}
                  className="group focus-visible:ring-ring flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                >
                  <span className="bg-paper/45 flex size-8 items-center justify-center rounded-full backdrop-blur-sm transition-transform group-hover:scale-115 motion-reduce:transition-none">
                    <span className="bg-paper size-3.5 rounded-full shadow-sm" />
                  </span>
                </button>
              }
            />
          </div>
        ))}
      </div>
      <h3 className="px-1 text-xl font-bold">{title}</h3>
      <ul className="divide-border border-border divide-y border-y">
        {points.map((point) => (
          <li key={point.id}>
            <Link
              href={getStandardRoute(routeTemplates, "product", {
                productHandle: point.handle,
              })}
              className="group focus-visible:ring-ring flex items-baseline justify-between gap-4 rounded-md px-1 py-3 text-sm outline-none focus-visible:ring-2"
            >
              <span className="font-semibold underline-offset-4 group-hover:underline">
                {point.title}
              </span>
              <span className="tabular-nums">{formatPrice(point.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}
