import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface CarouselArrowsProps {
  index: number;
  count: number;
  onPrev: () => void;
  onNext: () => void;
}

/** Prev / next pair for a carousel that does not loop. */
export function CarouselArrows({
  index,
  count,
  onPrev,
  onNext,
}: CarouselArrowsProps) {
  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        className="bg-card size-11 rounded-full"
        aria-label="Previous slide"
        disabled={index === 0}
        onClick={onPrev}
      >
        <ArrowLeft aria-hidden="true" />
      </Button>
      <Button
        variant="outline"
        className="bg-card size-11 rounded-full"
        aria-label="Next slide"
        disabled={index >= count - 1}
        onClick={onNext}
      >
        <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  );
}
