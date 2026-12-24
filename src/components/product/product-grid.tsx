import {
  ProductCard,
  type ProductCardProps,
} from "@/components/product/product-card";
import type { ProductCardData } from "@/lib/catalog/fragments";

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
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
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
