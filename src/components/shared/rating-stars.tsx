import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

export interface RatingStarsProps {
  rating: number;
  max?: number;
  className?: string;
  /** Star size class, e.g. `size-4`. */
  size?: string;
}

/** Five stars filled to the rating, read out as "Rated 4.5 out of 5". */
export function RatingStars({
  rating,
  max = 5,
  className,
  size = "size-4",
}: RatingStarsProps) {
  const fill = Math.max(0, Math.min(1, rating / max)) * 100;
  const stars = Array.from({ length: 5 }, (_, index) => (
    <Star key={index} className={cn(size, "shrink-0")} strokeWidth={1.75} />
  ));

  return (
    <span
      role="img"
      aria-label={`Rated ${rating.toFixed(1)} out of ${max}`}
      className={cn("relative inline-flex w-fit shrink-0", className)}
    >
      <span className="text-foreground/20 flex">{stars}</span>
      <span
        aria-hidden
        className="text-foreground absolute inset-y-0 left-0 flex overflow-hidden [&_svg]:fill-current"
        style={{ width: `${fill}%` }}
      >
        {stars}
      </span>
    </span>
  );
}
