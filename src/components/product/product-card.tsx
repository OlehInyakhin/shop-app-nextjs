import { getStandardRoute } from "@shopify/hydrogen";
import Image from "next/image";
import Link from "next/link";

import type { ProductCardData } from "@/lib/catalog/fragments";
import { formatPrice } from "@/lib/money";
import { routeTemplates } from "@/lib/route-templates";

interface ProductCardProps {
  product: ProductCardData;
}

export function ProductCard({ product }: ProductCardProps) {
  const price = product.priceRange.minVariantPrice;
  const compareAt = product.compareAtPriceRange.minVariantPrice;
  const isOnSale = Number(compareAt.amount) > Number(price.amount);

  return (
    <Link
      href={getStandardRoute(routeTemplates, "product", {
        productHandle: product.handle,
      })}
      className="group flex h-full flex-col overflow-hidden bg-[#f4f5f7] transition-transform duration-300 hover:-translate-y-1"
    >
      <div className="relative aspect-[285/301] overflow-hidden bg-[#f4f5f7]">
        {product.featuredImage ? (
          <Image
            src={product.featuredImage.url}
            alt={product.featuredImage.altText || product.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            sizes="(min-width: 1280px) 18vw, (min-width: 768px) 24vw, 100vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#898989]">
            No image
          </div>
        )}
        {!product.availableForSale ? (
          <span className="absolute top-4 left-4 bg-[#3a3a3a] px-2 py-1 text-xs font-medium text-white">
            Sold out
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-4 py-4">
        <h3 className="text-2xl leading-[1.2] font-semibold text-[#3a3a3a]">
          {product.title}
        </h3>
        <p className="line-clamp-1 text-base font-medium text-[#898989]">
          {product.vendor}
        </p>
        <div className="mt-1 flex items-baseline gap-3">
          <span className="text-xl font-semibold text-[#3a3a3a]">
            {formatPrice(price)}
          </span>
          {isOnSale ? (
            <span className="text-base text-[#b0b0b0] line-through">
              {formatPrice(compareAt)}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
