import type { ReactNode } from "react";

import { ProductImageFrame } from "@/components/product/product-image-frame";
import {
  ProductBuyBox,
  productLayoutClass,
} from "@/components/product/product-layout";
import { ProductPrice } from "@/components/product/product-price";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProductDetail } from "@/lib/catalog/products";

interface ProductPreviewProps {
  product: ProductDetail;
  heading: ReactNode;
  children?: ReactNode;
}

/**
 * Prerendered stand-in for `ProductDetails` while the URL's variant selection
 * is unknown: image, title, price and specs of the default variant are in the
 * static HTML, only the option pickers and the button are skeletons.
 */
export function ProductPreview({
  product,
  heading,
  children,
}: ProductPreviewProps) {
  const variant = product.selectedOrFirstAvailableVariant;
  const image =
    variant?.image ?? product.images.nodes[0] ?? product.featuredImage;
  const pickers = product.options.filter(
    (option) => option.optionValues.length > 1,
  );

  return (
    <div className={productLayoutClass}>
      <div className="flex flex-col gap-3 sm:gap-4">
        <ProductImageFrame image={image} title={product.title} />
        {product.images.nodes.length > 1 ? (
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 sm:gap-3">
            {product.images.nodes.map((node) => (
              <Skeleton
                key={node.id ?? node.url}
                className="aspect-square rounded-xl"
              />
            ))}
          </div>
        ) : null}
      </div>
      <ProductBuyBox>
        <div className="flex flex-col gap-3">
          {heading}
          <ProductPrice product={product} variant={variant} />
        </div>
        {pickers.length > 0 ? (
          <div className="flex flex-col gap-6">
            {pickers.map((option) => (
              <div key={option.name} className="flex flex-col gap-3">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-11 w-2/3 rounded-full" />
              </div>
            ))}
          </div>
        ) : null}
        <Skeleton className="h-12 w-full rounded-full" />
        {children}
      </ProductBuyBox>
    </div>
  );
}
