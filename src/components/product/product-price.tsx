import type { ProductFormData } from "@/lib/catalog/products";
import { formatPrice, isDiscounted } from "@/lib/money";
import { cn } from "@/lib/utils";

interface ProductPriceProps {
  product: Pick<ProductFormData, "priceRange">;
  variant: ProductFormData["selectedOrFirstAvailableVariant"] | undefined;
}

/** Price of the selected variant, or "From …" when none is selected. */
export function ProductPrice({ product, variant }: ProductPriceProps) {
  const { minVariantPrice, maxVariantPrice } = product.priceRange;
  const price = variant?.price ?? minVariantPrice;
  const compareAt = variant?.compareAtPrice;
  const onSale = isDiscounted(price, compareAt);

  return (
    <p className="flex items-baseline gap-3 text-2xl font-bold tabular-nums">
      {!variant && maxVariantPrice.amount !== price.amount ? (
        <span className="text-muted-foreground text-base font-medium">
          From
        </span>
      ) : null}
      <span className={cn(onSale && "text-destructive")}>
        {formatPrice(price)}
      </span>
      {onSale && compareAt ? (
        <s className="text-muted-foreground text-lg font-medium">
          <span className="sr-only">Regular price </span>
          {formatPrice(compareAt)}
        </s>
      ) : null}
    </p>
  );
}
