import type { ReactNode } from "react";

import {
  galleryClass,
  GalleryEmpty,
  GalleryImage,
  galleryImages,
  gallerySlideClass,
} from "@/components/product/product-gallery-layout";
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
  delivery: ReactNode;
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
  delivery,
  children,
}: ProductPreviewProps) {
  const variant = product.selectedOrFirstAvailableVariant;
  const images = galleryImages(product, variant?.image);
  const pickers = product.options.filter(
    (option) => option.optionValues.length > 1,
  );

  return (
    <div className={productLayoutClass}>
      <div className={galleryClass.viewport}>
        {images.length > 0 ? (
          <ul className={galleryClass.track}>
            {images.map((image, index) => (
              <li
                key={image.url}
                className={gallerySlideClass(index, images.length)}
              >
                <GalleryImage
                  image={image}
                  title={product.title}
                  index={index}
                />
              </li>
            ))}
          </ul>
        ) : (
          <GalleryEmpty />
        )}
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
        {variant?.availableForSale ? delivery : null}
        {children}
      </ProductBuyBox>
    </div>
  );
}
