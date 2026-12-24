import { RatingStars } from "@/components/shared/rating-stars";
import type { ProductDetail } from "@/lib/catalog/products";
import { defaultLocale } from "@/lib/money";
import { parseCount, parseRating } from "@/lib/reviews";

const dateFormat = new Intl.DateTimeFormat(defaultLocale, {
  dateStyle: "long",
  timeZone: "UTC",
});

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

/** Published `customer_review` metaobjects of the product, newest first. */
export function ProductReviews({ product }: { product: ProductDetail }) {
  const summary = parseRating(product.rating?.value);
  const count = parseCount(product.ratingCount?.value);
  const reviews = (product.reviews?.references?.nodes ?? []).flatMap((node) => {
    if (!("id" in node)) return [];
    const rating = parseRating(node.rating?.value);
    if (!rating || !node.author?.value) return [];
    return [
      {
        id: node.id,
        rating,
        title: node.title?.value,
        body: node.body?.value,
        author: node.author.value,
        date: node.date?.value,
      },
    ];
  });

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="border-border mt-16 scroll-mt-28 border-t pt-12 lg:mt-24 lg:pt-16"
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
        <div className="flex flex-col gap-4">
          <h2
            id="reviews-heading"
            className="text-3xl font-extrabold tracking-tight"
          >
            Reviews
          </h2>
          {summary && count > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="flex items-center gap-3">
                <span className="text-5xl font-extrabold tabular-nums">
                  {summary.rating.toFixed(1)}
                </span>
                <RatingStars
                  rating={summary.rating}
                  max={summary.max}
                  size="size-5"
                />
              </p>
              <p className="text-muted-foreground text-sm">
                Based on {count} {count === 1 ? "review" : "reviews"}
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground">
              No reviews yet. Bought it? Reviews open soon.
            </p>
          )}
        </div>

        {reviews.length > 0 ? (
          <ul className="divide-border flex flex-col divide-y">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="flex flex-col gap-2 py-6 first:pt-0"
              >
                <RatingStars
                  rating={review.rating.rating}
                  max={review.rating.max}
                />
                {review.title ? (
                  <h3 className="text-lg font-bold">{review.title}</h3>
                ) : null}
                {review.body ? (
                  <p className="text-muted-foreground leading-7">
                    {review.body}
                  </p>
                ) : null}
                <p className="text-sm">
                  <span className="font-semibold">{review.author}</span>
                  {review.date ? (
                    <>
                      <span className="text-muted-foreground"> · </span>
                      <time
                        dateTime={review.date}
                        className="text-muted-foreground"
                      >
                        {formatDate(review.date)}
                      </time>
                    </>
                  ) : null}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
