import {
  ProductCard,
  type ProductCardProps,
} from "@/components/product/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProductCardData } from "@/lib/catalog/fragments";

const gridClass =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4";

interface ProductGridProps {
  products: ProductCardData[];
  /** How many leading cards are above the fold and load eagerly. */
  eagerCount?: number;
  context?: ProductCardProps["context"];
  sizes?: string;
}

export function ProductGrid({
  products,
  eagerCount = 0,
  context,
  sizes,
}: ProductGridProps) {
  return (
    <ul className={gridClass}>
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            eager={index < eagerCount}
            context={context}
            sizes={sizes}
          />
        </li>
      ))}
    </ul>
  );
}

/** Placeholder with the same grid as `ProductGrid`. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={gridClass}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex flex-col gap-4">
          <Skeleton className="rounded-card aspect-square" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}
