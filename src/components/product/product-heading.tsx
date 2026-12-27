import { RatingStars } from "@/components/shared/rating-stars";
import type { ProductDetail } from "@/lib/catalog/products";
import { parseCount, parseRating } from "@/lib/reviews";

/** Product type, title and rating: the same for every variant. */
export function ProductHeading({ product }: { product: ProductDetail }) {
  const rating = parseRating(product.rating?.value);
  const ratingCount = parseCount(product.ratingCount?.value);

  return (
    <>
      {product.productType ? (
        <p className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">
          {product.productType}
        </p>
      ) : null}
      <h1 className="text-4xl font-extrabold tracking-tight text-balance lg:text-5xl">
        {product.title}
      </h1>
      {rating && ratingCount > 0 ? (
        <a
          href="#reviews"
          className="flex w-fit items-center gap-2 text-sm hover:underline hover:underline-offset-4"
        >
          <RatingStars rating={rating.rating} max={rating.max} />
          <span className="text-muted-foreground">
            {rating.rating.toFixed(1)} · {ratingCount}{" "}
            {ratingCount === 1 ? "review" : "reviews"}
          </span>
        </a>
      ) : null}
    </>
  );
}
